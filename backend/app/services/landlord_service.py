from typing import List, Optional
from sqlalchemy.orm import Session
from app.models import Landlord
from app.schemas import LandlordCreate, LandlordUpdate
from app.audit.service import log_audit_event

class LandlordService:
    @staticmethod
    def get_all(db: Session, search: Optional[str] = None, status: Optional[str] = None) -> List[Landlord]:
        query = db.query(Landlord)
        if search:
            s = f"%{search}%"
            query = query.filter(
                (Landlord.landlord_id.ilike(s)) |
                (Landlord.name.ilike(s)) |
                (Landlord.contact.ilike(s))
            )
        if status:
            query = query.filter(Landlord.status == status)
        return query.order_by(Landlord.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, landlord_id: str) -> Optional[Landlord]:
        query = db.query(Landlord).filter(Landlord.landlord_id == str(landlord_id))
        if str(landlord_id).isdigit():
            query = db.query(Landlord).filter((Landlord.landlord_id == str(landlord_id)) | (Landlord.id == int(landlord_id)))
        return query.first()

    @staticmethod
    def create(db: Session, data: LandlordCreate, user_id: str = "ADMIN", role: str = "ADMIN") -> Landlord:
        landlord = Landlord(
            landlord_id=data.landlord_id,
            name=data.name,
            contact=data.contact,
            rating=data.rating or 4.5,
            total_properties=data.total_properties or 0,
            status=data.status or "Active"
        )
        db.add(landlord)
        db.commit()
        db.refresh(landlord)

        log_audit_event(
            db,
            action="CREATE_LANDLORD",
            entity_type="LANDLORD",
            entity_id=landlord.landlord_id,
            user_id=user_id,
            role=role,
            metadata={"name": landlord.name, "rating": landlord.rating}
        )
        return landlord

    @staticmethod
    def update(db: Session, landlord_id: str, data: LandlordUpdate, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Landlord]:
        landlord = LandlordService.get_by_id(db, landlord_id)
        if not landlord:
            return None

        update_dict = data.dict(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(landlord, key, value)

        db.commit()
        db.refresh(landlord)

        log_audit_event(
            db,
            action="UPDATE_LANDLORD",
            entity_type="LANDLORD",
            entity_id=landlord_id,
            user_id=user_id,
            role=role,
            metadata=update_dict
        )
        return landlord

landlord_service = LandlordService()
