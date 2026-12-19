from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from app.models import Application, Property, PurchaseTransaction
from app.schemas import ApplicationCreate, ApplicationUpdate
from app.audit.service import log_audit_event

class ApplicationService:
    @staticmethod
    def get_all(db: Session, tenant_id: Optional[str] = None, property_id: Optional[str] = None, status: Optional[str] = None, property_ids: Optional[list[str]] = None) -> List[Application]:
        query = db.query(Application)
        if tenant_id:
            query = query.filter(Application.tenant_id == tenant_id)
        if property_id:
            query = query.filter(Application.property_id == property_id)
        if property_ids is not None:
            query = query.filter(Application.property_id.in_(property_ids)) if property_ids else query.filter(Application.id == -1)
        if status:
            query = query.filter(Application.status == status)
        return query.order_by(Application.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, application_id: str) -> Optional[Application]:
        return db.query(Application).filter(Application.application_id == application_id).first()

    @staticmethod
    def create(db: Session, data: ApplicationCreate, user_id: str = "TENANT", role: str = "TENANT") -> Application:
        app = Application(
            application_id=data.application_id,
            tenant_id=data.tenant_id,
            property_id=data.property_id,
            request_type=data.request_type or "Rent",
            application_date=data.application_date,
            status=data.status or "Submitted",
            decision_date=data.decision_date,
            decision_reason=data.decision_reason
        )
        db.add(app)
        db.commit()
        db.refresh(app)

        log_audit_event(
            db,
            action="SUBMIT_APPLICATION",
            entity_type="APPLICATION",
            entity_id=app.application_id,
            user_id=user_id,
            role=role,
            metadata={"property": app.property_id, "tenant": app.tenant_id}
        )
        return app

    @staticmethod
    def update_decision(
        db: Session,
        application_id: str,
        new_status: str,
        reason: Optional[str] = None,
        user_id: str = "MANAGER",
        role: str = "MANAGER"
    ) -> Optional[Application]:
        app = ApplicationService.get_by_id(db, application_id)
        if not app:
            return None

        app.status = new_status
        app.decision_date = datetime.utcnow().strftime("%Y-%m-%d")
        if reason:
            app.decision_reason = reason

        if new_status == "Approved" and app.request_type == "Buy":
            existing = db.query(PurchaseTransaction).filter(PurchaseTransaction.application_id == app.application_id).first()
            prop = db.query(Property).filter(Property.property_id == app.property_id).first()
            if not existing and prop and prop.sale_price is not None and prop.owner_id:
                db.add(PurchaseTransaction(
                    transaction_id=f"SALE-{app.application_id}",
                    application_id=app.application_id,
                    property_id=prop.property_id,
                    tenant_id=app.tenant_id,
                    landlord_id=prop.owner_id,
                    sale_price=prop.sale_price,
                    status="Payment Due",
                ))

        db.commit()
        db.refresh(app)

        log_audit_event(
            db,
            action=f"APPLICATION_{new_status.upper()}",
            entity_type="APPLICATION",
            entity_id=application_id,
            user_id=user_id,
            role=role,
            metadata={"decision": new_status, "reason": reason}
        )
        return app

    @staticmethod
    def withdraw(db: Session, application_id: str, user_id: str = "TENANT", role: str = "TENANT") -> Optional[Application]:
        app = ApplicationService.get_by_id(db, application_id)
        if not app:
            return None

        app.status = "Withdrawn"
        db.commit()
        db.refresh(app)

        log_audit_event(
            db,
            action="WITHDRAW_APPLICATION",
            entity_type="APPLICATION",
            entity_id=application_id,
            user_id=user_id,
            role=role,
            metadata={"status": "Withdrawn"}
        )
        return app

application_service = ApplicationService()
