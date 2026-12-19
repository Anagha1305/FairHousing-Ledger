import json
import hashlib
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models import Lease, Property
from app.schemas import LeaseCreate, LeaseUpdate
from app.audit.service import log_audit_event
from app.blockchain.client import blockchain_service, calculate_record_hash

class LeaseService:
    @staticmethod
    def get_all(db: Session, tenant_id: Optional[str] = None, landlord_id: Optional[str] = None, status: Optional[str] = None) -> List[Lease]:
        query = db.query(Lease)
        if tenant_id:
            query = query.filter(Lease.tenant_id == tenant_id)
        if landlord_id:
            query = query.filter(Lease.landlord_id == landlord_id)
        if status:
            query = query.filter(Lease.status == status)
        return query.order_by(Lease.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, lease_id: str) -> Optional[Lease]:
        query = db.query(Lease).filter(Lease.lease_id == str(lease_id))
        if str(lease_id).isdigit():
            query = db.query(Lease).filter((Lease.lease_id == str(lease_id)) | (Lease.id == int(lease_id)))
        return query.first()

    @staticmethod
    def update(db: Session, lease_id: str, data: Any, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Lease]:
        lease = LeaseService.get_by_id(db, lease_id)
        if not lease:
            return None
        update_data = data.dict(exclude_unset=True) if hasattr(data, "dict") else dict(data)
        for field, value in update_data.items():
            if value is not None and hasattr(lease, field):
                setattr(lease, field, value)
        db.commit()
        db.refresh(lease)
        log_audit_event(
            db,
            action="UPDATE_LEASE",
            entity_type="LEASE",
            entity_id=lease.lease_id,
            user_id=user_id,
            role=role,
            metadata={"updated_fields": list(update_data.keys())}
        )
        return lease

    @staticmethod
    def create(db: Session, data: LeaseCreate, user_id: str = "ADMIN", role: str = "ADMIN") -> Dict[str, Any]:
        """
        Executes the 7-step Lease Creation pipeline:
        1. Save lease to PostgreSQL.
        2. Create audit event.
        3. Calculate a record hash.
        4. Create blockchain transaction/block.
        5. Store transaction information.
        6. Update Merkle tree registry.
        7. Return blockchain verification information to frontend.
        """
        # Step 3: Calculate deterministic record hash
        lease_data_dict = {
            "lease_id": data.lease_id,
            "tenant_id": data.tenant_id,
            "property_id": data.property_id,
            "landlord_id": data.landlord_id,
            "start_date": data.start_date,
            "end_date": data.end_date,
            "monthly_rent": data.monthly_rent,
            "deposit": data.deposit
            , "broker_code": data.broker_code,
            "deal_value": data.deal_value,
            "deal_duration": data.deal_duration
        }
        record_hash = calculate_record_hash(lease_data_dict)

        # Step 1: Save lease to PostgreSQL
        lease = Lease(
            lease_id=data.lease_id,
            tenant_id=data.tenant_id,
            property_id=data.property_id,
            landlord_id=data.landlord_id,
            start_date=data.start_date,
            end_date=data.end_date,
            monthly_rent=data.monthly_rent,
            deposit=data.deposit,
            broker_code=data.broker_code,
            deal_value=data.deal_value,
            deal_duration=data.deal_duration,
            status=data.status or "Active",
            document_hash=record_hash
        )
        db.add(lease)

        # Update property status to Rented
        prop = db.query(Property).filter(Property.property_id == data.property_id).first()
        if prop:
            prop.status = "Rented"

        db.commit()
        db.refresh(lease)

        # Step 4 & 5: Create blockchain transaction / block
        bc_record = blockchain_service.commit_record(
            db=db,
            record_id=lease.lease_id,
            record_type="LEASE",
            record_data=lease_data_dict,
            actor=role
        )

        # Step 2: Create audit event
        audit_entry = log_audit_event(
            db,
            action="CREATE_LEASE",
            entity_type="LEASE",
            entity_id=lease.lease_id,
            user_id=user_id,
            role=role,
            metadata={"rent": lease.monthly_rent, "tenant": lease.tenant_id, "property": lease.property_id},
            transaction_hash=bc_record.transaction_hash
        )

        # Step 6 & 7: Return lease with verification info
        return {
            "lease": lease,
            "blockchain": {
                "blockNumber": bc_record.block_number,
                "transactionHash": bc_record.transaction_hash,
                "recordHash": bc_record.record_hash,
                "previousHash": bc_record.previous_record_hash,
                "actor": bc_record.actor,
                "timestamp": bc_record.timestamp.isoformat(),
                "status": "COMMITTED_ON_CHAIN"
            },
            "auditId": audit_entry.audit_id
        }

    @staticmethod
    def renew(db: Session, lease_id: str, new_end_date: str, new_rent: Optional[float] = None, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Lease]:
        lease = LeaseService.get_by_id(db, lease_id)
        if not lease:
            return None

        old_end = lease.end_date
        old_rent = lease.monthly_rent

        lease.end_date = new_end_date
        if new_rent is not None:
            lease.monthly_rent = new_rent
        lease.status = "Renewed"

        db.commit()
        db.refresh(lease)

        log_audit_event(
            db,
            action="RENEW_LEASE",
            entity_type="LEASE",
            entity_id=lease_id,
            user_id=user_id,
            role=role,
            metadata={"old_end": old_end, "new_end": new_end_date, "old_rent": old_rent, "new_rent": lease.monthly_rent}
        )
        return lease

    @staticmethod
    def terminate(db: Session, lease_id: str, reason: str = "Terminated by mutual consent", user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Lease]:
        lease = LeaseService.get_by_id(db, lease_id)
        if not lease:
            return None

        lease.status = "Terminated"

        # Set property back to Active
        prop = db.query(Property).filter(Property.property_id == lease.property_id).first()
        if prop:
            prop.status = "Active"

        db.commit()
        db.refresh(lease)

        log_audit_event(
            db,
            action="TERMINATE_LEASE",
            entity_type="LEASE",
            entity_id=lease_id,
            user_id=user_id,
            role=role,
            metadata={"reason": reason}
        )
        return lease

lease_service = LeaseService()
