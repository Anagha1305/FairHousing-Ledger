from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth.security import get_current_user
from app.database import get_db
from app.models import Landlord, Property, PurchaseTransaction, User

router = APIRouter(prefix="/purchase-transactions", tags=["Property Sales"])

class PaymentReference(BaseModel):
    reference: str

def landlord_id(user: User, db: Session) -> Optional[str]:
    if user.role != "LANDLORD": return None
    owner = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{user.username}").first()
    if not owner: owner = db.query(Landlord).filter(Landlord.contact == user.email).first()
    return owner.landlord_id if owner else None

def shape(tx):
    return {"id": tx.id, "transaction_id": tx.transaction_id, "application_id": tx.application_id, "property_id": tx.property_id, "tenant_id": tx.tenant_id, "landlord_id": tx.landlord_id, "sale_price": tx.sale_price, "status": tx.status, "payment_reference": tx.payment_reference, "created_at": tx.created_at, "closed_at": tx.closed_at}

@router.get("")
def list_transactions(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(PurchaseTransaction)
    if user.role == "TENANT": query = query.filter(PurchaseTransaction.tenant_id == f"TEN-{user.username}")
    elif user.role == "LANDLORD": query = query.filter(PurchaseTransaction.landlord_id == landlord_id(user, db))
    elif user.role not in {"ADMIN", "MANAGER", "AUDITOR"}: raise HTTPException(status_code=403, detail="Not authorized")
    return [shape(tx) for tx in query.order_by(PurchaseTransaction.created_at.desc()).all()]

@router.post("/{transaction_id}/payment-reference")
def submit_payment_reference(transaction_id: str, data: PaymentReference, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role != "TENANT": raise HTTPException(status_code=403, detail="Tenant account required")
    tx = db.query(PurchaseTransaction).filter(PurchaseTransaction.transaction_id == transaction_id, PurchaseTransaction.tenant_id == f"TEN-{user.username}").first()
    if not tx: raise HTTPException(status_code=404, detail="Purchase transaction not found")
    if tx.status != "Payment Due": raise HTTPException(status_code=400, detail="Payment reference has already been submitted")
    tx.payment_reference = data.reference.strip()
    if not tx.payment_reference: raise HTTPException(status_code=400, detail="Payment reference is required")
    tx.status = "Payment Submitted"; db.commit(); db.refresh(tx)
    return shape(tx)

@router.put("/{transaction_id}/close")
def close_sale(transaction_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in {"LANDLORD", "ADMIN", "MANAGER"}: raise HTTPException(status_code=403, detail="Landlord or staff account required")
    tx = db.query(PurchaseTransaction).filter(PurchaseTransaction.transaction_id == transaction_id).first()
    if not tx: raise HTTPException(status_code=404, detail="Purchase transaction not found")
    owner_id = landlord_id(user, db)
    if owner_id and tx.landlord_id != owner_id: raise HTTPException(status_code=404, detail="Purchase transaction not found")
    if tx.status != "Payment Submitted": raise HTTPException(status_code=400, detail="The tenant must submit a payment reference before closing")
    tx.status = "Closed"; tx.closed_at = datetime.utcnow()
    prop = db.query(Property).filter(Property.property_id == tx.property_id).first()
    if prop: prop.status = "Sold"
    db.commit(); db.refresh(tx)
    return shape(tx)
