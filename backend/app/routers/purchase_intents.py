import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth.security import get_current_user
from app.database import get_db
from app.models import Landlord, PurchaseIntent, User

router = APIRouter(prefix="/purchase-intents", tags=["Landlord Purchase Interests"])

class PurchaseIntentInput(BaseModel):
    city: str
    state: Optional[str] = None
    property_type: Optional[str] = None
    max_budget: Optional[float] = None
    notes: Optional[str] = None

def landlord_for(user: User, db: Session) -> Landlord:
    if user.role != "LANDLORD":
        raise HTTPException(status_code=403, detail="Landlord account required")
    landlord = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{user.username}").first()
    if not landlord:
        landlord = db.query(Landlord).filter(Landlord.contact == user.email).first()
    if not landlord:
        raise HTTPException(status_code=400, detail="Landlord profile is missing")
    return landlord

@router.get("")
def list_my_purchase_intents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    landlord = landlord_for(user, db)
    return db.query(PurchaseIntent).filter(PurchaseIntent.landlord_id == landlord.landlord_id).order_by(PurchaseIntent.created_at.desc()).all()

@router.post("")
def create_purchase_intent(data: PurchaseIntentInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    landlord = landlord_for(user, db)
    intent = PurchaseIntent(intent_id="BUY-" + uuid.uuid4().hex[:10].upper(), landlord_id=landlord.landlord_id, **data.dict())
    db.add(intent); db.commit(); db.refresh(intent)
    return intent

