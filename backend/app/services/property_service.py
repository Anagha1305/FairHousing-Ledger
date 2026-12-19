from typing import List, Optional
from sqlalchemy.orm import Session
from app.models import Property
from app.schemas import PropertyCreate, PropertyUpdate
from app.audit.service import log_audit_event

class PropertyService:
    @staticmethod
    def get_all(db: Session, search: Optional[str] = None, status: Optional[str] = None, owner_id: Optional[str] = None) -> List[Property]:
        query = db.query(Property)
        if search:
            s = f"%{search}%"
            query = query.filter(
                (Property.property_id.ilike(s)) |
                (Property.address.ilike(s)) |
                (Property.city.ilike(s)) |
                (Property.owner_id.ilike(s))
            )
        if status:
            query = query.filter(Property.status == status)
        if owner_id:
            query = query.filter(Property.owner_id == owner_id)
        return query.order_by(Property.created_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, property_id: str) -> Optional[Property]:
        return db.query(Property).filter(Property.property_id == property_id).first()

    @staticmethod
    def create(db: Session, data: PropertyCreate, user_id: str = "ADMIN", role: str = "ADMIN") -> Property:
        prop = Property(
            property_id=data.property_id,
            address=data.address,
            city=data.city,
            state=data.state,
            country=data.country or "USA",
            property_type=data.property_type or "Apartment",
            bedrooms=data.bedrooms or 1,
            bathrooms=data.bathrooms or 1.0,
            owner_id=data.owner_id,
            broker_code=data.broker_code,
            deal_value=data.deal_value,
            deal_duration=data.deal_duration,
            listing_type=data.listing_type or "Rent",
            monthly_rent_price=data.monthly_rent_price,
            sale_price=data.sale_price,
            status=data.status or "Active"
        )
        db.add(prop)
        db.commit()
        db.refresh(prop)

        log_audit_event(
            db,
            action="CREATE_PROPERTY",
            entity_type="PROPERTY",
            entity_id=prop.property_id,
            user_id=user_id,
            role=role,
            metadata={"address": prop.address, "city": prop.city, "owner": prop.owner_id}
        )
        return prop

    @staticmethod
    def update(db: Session, property_id: str, data: PropertyUpdate, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Property]:
        prop = PropertyService.get_by_id(db, property_id)
        if not prop:
            return None

        update_dict = data.dict(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(prop, key, value)

        db.commit()
        db.refresh(prop)

        log_audit_event(
            db,
            action="UPDATE_PROPERTY",
            entity_type="PROPERTY",
            entity_id=property_id,
            user_id=user_id,
            role=role,
            metadata=update_dict
        )
        return prop

    @staticmethod
    def soft_delete(db: Session, property_id: str, user_id: str = "ADMIN", role: str = "ADMIN") -> Optional[Property]:
        prop = PropertyService.get_by_id(db, property_id)
        if not prop:
            return None

        prop.status = "Inactive"
        db.commit()
        db.refresh(prop)

        log_audit_event(
            db,
            action="SOFT_DELETE_PROPERTY",
            entity_type="PROPERTY",
            entity_id=property_id,
            user_id=user_id,
            role=role,
            metadata={"new_status": "Inactive"}
        )
        return prop

property_service = PropertyService()
