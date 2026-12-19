from calendar import monthrange
from datetime import date, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth.security import get_current_active_user
from app.database import get_db
from app.models import Lease, RentPayment, User, Landlord

router = APIRouter(prefix="/payments", tags=["Payments"])


def month_due(year: int, month: int, day: int) -> date:
    return date(year, month, min(day, monthrange(year, month)[1]))


def create_upcoming_payments(db: Session, leases):
    """Create the next three installments for the supplied authorized leases."""
    today = date.today()
    month_index = today.year * 12 + today.month - 1
    lease_ids = [lease.lease_id for lease in leases]
    existing = {(p.lease_id, p.due_date) for p in db.query(RentPayment).filter(RentPayment.lease_id.in_(lease_ids)).all()} if lease_ids else set()
    for lease in leases:
        try:
            start = date.fromisoformat(lease.start_date[:10])
            end = date.fromisoformat(lease.end_date[:10])
        except (TypeError, ValueError):
            continue
        for offset in range(3):
            target = month_index + offset
            year, month = target // 12, target % 12 + 1
            due = month_due(year, month, start.day)
            if due < start or due > end:
                continue
            due_text = due.isoformat()
            if (lease.lease_id, due_text) not in existing:
                db.add(RentPayment(payment_id=f"PAY-{uuid4().hex[:12].upper()}", lease_id=lease.lease_id, due_date=due_text, amount=lease.monthly_rent, status="Pending"))
                existing.add((lease.lease_id, due_text))
    db.commit()


@router.get("")
def list_payments(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    query = db.query(Lease)
    if current_user.role == "TENANT":
        query = query.filter(Lease.tenant_id == f"TEN-{current_user.username}")
    elif current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        query = query.filter(Lease.landlord_id == (owner.landlord_id if owner else "__no_access__"))
    elif current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Not authorized")
    leases = query.filter(Lease.status.in_(["Active", "Renewed"])).all()
    create_upcoming_payments(db, leases)
    lease_ids = [lease.lease_id for lease in leases]
    payments = db.query(RentPayment).filter(RentPayment.lease_id.in_(lease_ids)).order_by(RentPayment.due_date.asc()).all() if lease_ids else []
    today = date.today()
    return [{"payment_id": p.payment_id, "lease_id": p.lease_id, "due_date": p.due_date, "amount": p.amount,
             "status": "Overdue" if p.status == "Pending" and p.due_date < today.isoformat() else p.status,
             "paid_at": p.paid_at.isoformat() if p.paid_at else None} for p in payments]


class PaymentStatusUpdate(BaseModel):
    status: str


@router.patch("/{payment_id}")
def update_payment(payment_id: str, payload: PaymentStatusUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if current_user.role not in {"ADMIN", "MANAGER", "LANDLORD", "TENANT"}:
        raise HTTPException(status_code=403, detail="You cannot update payment status")
    payment = db.query(RentPayment).filter(RentPayment.payment_id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    lease = db.query(Lease).filter(Lease.lease_id == payment.lease_id).first()
    if current_user.role == "TENANT" and (not lease or lease.tenant_id != f"TEN-{current_user.username}"):
        raise HTTPException(status_code=404, detail="Payment not found")
    if current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        if not lease or not owner or lease.landlord_id != owner.landlord_id:
            raise HTTPException(status_code=404, detail="Payment not found")
    if payload.status not in {"Paid", "Pending"}:
        raise HTTPException(status_code=400, detail="Status must be Paid or Pending")
    payment.status = payload.status
    payment.paid_at = datetime.utcnow() if payload.status == "Paid" else None
    db.commit()
    db.refresh(payment)
    return {"payment_id": payment.payment_id, "lease_id": payment.lease_id, "due_date": payment.due_date,
            "amount": payment.amount, "status": payment.status, "paid_at": payment.paid_at.isoformat() if payment.paid_at else None}
