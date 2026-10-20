from typing import List, Optional
from sqlalchemy.orm import Session
from app.models import Complaint
from app.schemas import ComplaintCreate, ComplaintUpdate
from app.audit.service import log_audit_event

class ComplaintService:
    @staticmethod
    def get_all(
        db: Session,
        tenant_id: Optional[str] = None,
        landlord_id: Optional[str] = None,
        category: Optional[str] = None,
        status: Optional[str] = None
    ) -> List[Complaint]:
        query = db.query(Complaint)
        if tenant_id:
            query = query.filter(Complaint.tenant_id == tenant_id)
        if landlord_id:
            query = query.filter(Complaint.landlord_id == landlord_id)
        if category:
            query = query.filter(Complaint.category == category)
        if status:
            query = query.filter(Complaint.status == status)
        return query.order_by(Complaint.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, complaint_id: str) -> Optional[Complaint]:
        return db.query(Complaint).filter(Complaint.complaint_id == complaint_id).first()

    @staticmethod
    def create(db: Session, data: ComplaintCreate, user_id: str = "TENANT", role: str = "TENANT") -> Complaint:
        complaint = Complaint(
            complaint_id=data.complaint_id,
            tenant_id=data.tenant_id,
            landlord_id=data.landlord_id,
            category=data.category,
            description=data.description,
            status=data.status or "Open"
        )
        db.add(complaint)
        db.commit()
        db.refresh(complaint)

        log_audit_event(
            db,
            action="FILE_COMPLAINT",
            entity_type="COMPLAINT",
            entity_id=complaint.complaint_id,
            user_id=user_id,
            role=role,
            metadata={
                "category": complaint.category,
                "landlord": complaint.landlord_id,
                "notice": "Potential discriminatory indicator registered as allegation for formal review."
            }
        )
        return complaint

    @staticmethod
    def update_status(db: Session, complaint_id: str, new_status: str, notes: Optional[str] = None, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Complaint]:
        complaint = ComplaintService.get_by_id(db, complaint_id)
        if not complaint:
            return None

        old_status = complaint.status
        complaint.status = new_status
        db.commit()
        db.refresh(complaint)

        log_audit_event(
            db,
            action="UPDATE_COMPLAINT_STATUS",
            entity_type="COMPLAINT",
            entity_id=complaint_id,
            user_id=user_id,
            role=role,
            metadata={"old_status": old_status, "new_status": new_status, "notes": notes}
        )
        return complaint

complaint_service = ComplaintService()
