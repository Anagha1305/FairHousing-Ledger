from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import LeaseCreate, LeaseResponse
from app.services.lease_service import lease_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/leases", tags=["Leases"])

class LeaseRenewRequest(BaseModel):
    new_end_date: str
    new_rent: Optional[float] = None

class LeaseTerminateRequest(BaseModel):
    reason: Optional[str] = "Terminated by mutual agreement"

@router.get("", response_model=List[LeaseResponse])
def get_leases(
    tenant_id: Optional[str] = None,
    landlord_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return lease_service.get_all(db, tenant_id=tenant_id, landlord_id=landlord_id, status=status)

@router.get("/{lease_id}")
def get_lease(lease_id: str, db: Session = Depends(get_db)):
    lease = lease_service.get_by_id(db, lease_id)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease

@router.post("", status_code=status.HTTP_201_CREATED)
def create_lease(
    data: LeaseCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    existing = lease_service.get_by_id(db, data.lease_id)
    if existing:
        raise HTTPException(status_code=400, detail="Lease ID already exists")
    return lease_service.create(db, data, user_id=user_id, role=role)

@router.put("/{lease_id}")
def update_lease(
    lease_id: str,
    data: dict,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    lease = lease_service.update(db, lease_id, data, user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease

@router.put("/{lease_id}/renew")
def renew_lease(
    lease_id: str,
    data: LeaseRenewRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    lease = lease_service.renew(db, lease_id, data.new_end_date, data.new_rent, user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease

@router.post("/{lease_id}/terminate")
def terminate_lease(
    lease_id: str,
    data: LeaseTerminateRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    lease = lease_service.terminate(db, lease_id, data.reason or "Terminated", user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease
