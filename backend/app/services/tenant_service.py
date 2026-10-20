from typing import List, Optional
from sqlalchemy.orm import Session
from app.models import Tenant
from app.schemas import TenantCreate, TenantUpdate
from app.audit.service import log_audit_event

class TenantService:
    @staticmethod
    def get_all(db: Session, search: Optional[str] = None, status: Optional[str] = None) -> List[Tenant]:
        query = db.query(Tenant)
        if search:
            s = f"%{search}%"
            query = query.filter(
                (Tenant.tenant_id.ilike(s)) |
                (Tenant.name.ilike(s)) |
                (Tenant.email.ilike(s)) |
                (Tenant.occupation.ilike(s))
            )
        if status:
            query = query.filter(Tenant.status == status)
        return query.order_by(Tenant.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, tenant_id: str) -> Optional[Tenant]:
        query = db.query(Tenant).filter(Tenant.tenant_id == str(tenant_id))
        if str(tenant_id).isdigit():
            query = db.query(Tenant).filter((Tenant.tenant_id == str(tenant_id)) | (Tenant.id == int(tenant_id)))
        return query.first()

    @staticmethod
    def create(db: Session, data: TenantCreate, user_id: str = "ADMIN", role: str = "ADMIN") -> Tenant:
        tenant = Tenant(
            tenant_id=data.tenant_id,
            name=data.name,
            date_of_birth=data.date_of_birth,
            email=data.email,
            phone=data.phone,
            occupation=data.occupation,
            annual_income=data.annual_income or 0.0,
            status=data.status or "Active"
        )
        db.add(tenant)
        db.commit()
        db.refresh(tenant)

        log_audit_event(
            db,
            action="CREATE_TENANT",
            entity_type="TENANT",
            entity_id=tenant.tenant_id,
            user_id=user_id,
            role=role,
            metadata={"name": tenant.name, "email": tenant.email, "occupation": tenant.occupation}
        )
        return tenant

    @staticmethod
    def update(db: Session, tenant_id: str, data: TenantUpdate, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Tenant]:
        tenant = TenantService.get_by_id(db, tenant_id)
        if not tenant:
            return None

        update_dict = data.dict(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(tenant, key, value)

        db.commit()
        db.refresh(tenant)

        log_audit_event(
            db,
            action="UPDATE_TENANT",
            entity_type="TENANT",
            entity_id=tenant_id,
            user_id=user_id,
            role=role,
            metadata=update_dict
        )
        return tenant

    @staticmethod
    def deactivate(db: Session, tenant_id: str, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Tenant]:
        tenant = TenantService.get_by_id(db, tenant_id)
        if not tenant:
            return None

        tenant.status = "Deactivated"
        db.commit()
        db.refresh(tenant)

        log_audit_event(
            db,
            action="DEACTIVATE_TENANT",
            entity_type="TENANT",
            entity_id=tenant_id,
            user_id=user_id,
            role=role,
            metadata={"new_status": "Deactivated"}
        )
        return tenant

tenant_service = TenantService()
