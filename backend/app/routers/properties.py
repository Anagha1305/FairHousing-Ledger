from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import PropertyCreate, PropertyUpdate, PropertyResponse
from app.services.property_service import property_service
from app.auth.security import get_optional_current_user, get_current_user
from app.models import User, Broker, Property, Landlord

router = APIRouter(prefix="/properties", tags=["Properties"])

def landlord_scope(current_user: Optional[User], db: Session) -> Optional[str]:
    if not current_user or current_user.role != "LANDLORD":
        return None
    landlord = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{current_user.username}").first()
    if not landlord:
        landlord = db.query(Landlord).filter(Landlord.contact == current_user.email).first()
    if not landlord:
        landlord = Landlord(landlord_id=f"LAND-{current_user.username}", name=current_user.full_name or current_user.username, contact=current_user.email)
        db.add(landlord); db.commit(); db.refresh(landlord)
    return landlord.landlord_id

@router.get("", response_model=List[PropertyResponse])
def get_properties(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Property management access required")
    owner_id = landlord_scope(current_user, db)
    props = property_service.get_all(db, search=search, status=status, owner_id=owner_id)
    codes = {p.broker_code for p in props if p.broker_code}
    brokers = {b.broker_code: b for b in db.query(Broker).filter(Broker.broker_code.in_(codes)).all()} if codes else {}
    return [{**{column.name: getattr(p, column.name) for column in Property.__table__.columns}, "broker_name": getattr(brokers.get(p.broker_code), "name", None), "broker_email": getattr(brokers.get(p.broker_code), "email", None), "broker_phone": getattr(brokers.get(p.broker_code), "phone", None)} for p in props]

@router.get("/marketplace", response_model=List[PropertyResponse])
def get_marketplace_properties(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in {"TENANT", "LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Sign in to browse property listings")
    rows = db.query(Property, Broker.name, Broker.email, Broker.phone).outerjoin(Broker, Property.broker_code == Broker.broker_code).filter(
        Property.status.in_(["Active", "Rented"]), Property.listing_type.in_(["Rent", "Sell"])
    ).filter(Property.status == "Active").order_by(Property.created_at.desc()).all()
    return [{**{column.name: getattr(prop, column.name) for column in Property.__table__.columns}, "broker_name": broker_name, "broker_email": broker_email, "broker_phone": broker_phone} for prop, broker_name, broker_email, broker_phone in rows]

@router.get("/{property_id}", response_model=PropertyResponse)
def get_property(property_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Property management access required")
    prop = property_service.get_by_id(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    owner_id = landlord_scope(current_user, db)
    if owner_id and prop.owner_id != owner_id:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop

@router.post("", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
def create_property(
    data: PropertyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only landlords or staff can register properties")
    if data.listing_type == "Sell" and not (data.sale_price and data.sale_price > 0):
        raise HTTPException(status_code=400, detail="Enter a sale price for a property listed for sale")
    if data.listing_type == "Rent" and not (data.monthly_rent_price and data.monthly_rent_price > 0):
        raise HTTPException(status_code=400, detail="Enter the monthly rent for a rental listing")
    user_id = current_user.username
    role = current_user.role
    owner_id = landlord_scope(current_user, db)
    if owner_id:
        data = data.copy(update={"owner_id": owner_id})
    existing = property_service.get_by_id(db, data.property_id)
    if existing:
        raise HTTPException(status_code=400, detail="Property ID already exists")
    return property_service.create(db, data, user_id=user_id, role=role)

@router.put("/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: str,
    data: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only landlords or staff can update properties")
    user_id = current_user.username
    role = current_user.role
    owner_id = landlord_scope(current_user, db)
    existing = property_service.get_by_id(db, property_id)
    if owner_id and existing and existing.owner_id != owner_id:
        raise HTTPException(status_code=404, detail="Property not found")
    if owner_id:
        data = data.copy(update={"owner_id": owner_id})
    prop = property_service.update(db, property_id, data, user_id=user_id, role=role)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop

@router.delete("/{property_id}", response_model=PropertyResponse)
def soft_delete_property(
    property_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only landlords or staff can deactivate properties")
    user_id = current_user.username
    role = current_user.role
    owner_id = landlord_scope(current_user, db)
    existing = property_service.get_by_id(db, property_id)
    if owner_id and existing and existing.owner_id != owner_id:
        raise HTTPException(status_code=404, detail="Property not found")
    prop = property_service.soft_delete(db, property_id, user_id=user_id, role=role)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop
