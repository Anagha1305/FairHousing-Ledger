from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Broker, Landlord, User
from app.auth.security import get_optional_current_user

router = APIRouter(prefix="/brokers", tags=["Organization - Brokers"])

class BrokerInput(BaseModel):
    broker_code: str
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    deal_value: Optional[float] = None
    deal_duration: Optional[str] = None

@router.get("")
def list_brokers(db: Session = Depends(get_db), current_user: Optional[User] = Depends(get_optional_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Sign in required")
    query = db.query(Broker)
    if current_user.role == "LANDLORD":
        query = query.filter(Broker.landlord_id == f"LAND-{current_user.username}")
    elif current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Broker management is for landlords and staff")
    return query.order_by(Broker.name).all()

@router.post("")
def create_broker(data: BrokerInput, db: Session = Depends(get_db), current_user: Optional[User] = Depends(get_optional_current_user)):
    if not current_user or current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Broker registration is for landlords and staff")
    if db.query(Broker).filter(Broker.broker_code == data.broker_code).first():
        raise HTTPException(status_code=400, detail="Broker code already exists")
    landlord = None
    if current_user.role == "LANDLORD":
        landlord = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{current_user.username}").first()
        if not landlord:
            landlord = db.query(Landlord).filter(Landlord.contact == current_user.email).first()
        if not landlord:
            raise HTTPException(status_code=400, detail="Landlord profile is missing")
    broker = Broker(**data.dict(), landlord_id=landlord.landlord_id if landlord else None)
    db.add(broker); db.commit(); db.refresh(broker)
    return broker
