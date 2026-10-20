from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ComplaintCreate, ComplaintResponse
from app.services.complaint_service import complaint_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/complaints", tags=["Housing Discrimination Tracker"])

class ComplaintStatusUpdate(BaseModel):
    status: str # Open, Investigating, Resolved, Closed
    notes: Optional[str] = None

@router.get("", response_model=List[ComplaintResponse])
def get_complaints(
    tenant_id: Optional[str] = None,
    landlord_id: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return complaint_service.get_all(db, tenant_id=tenant_id, landlord_id=landlord_id, category=category, status=status)

@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(complaint_id: str, db: Session = Depends(get_db)):
    comp = complaint_service.get_by_id(db, complaint_id)
    if not comp:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return comp

@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def file_complaint(
    data: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "TENANT"
    role = current_user.role if current_user else "TENANT"
    existing = complaint_service.get_by_id(db, data.complaint_id)
    if existing:
        raise HTTPException(status_code=400, detail="Complaint ID already exists")
    return complaint_service.create(db, data, user_id=user_id, role=role)

@router.put("/{complaint_id}", response_model=ComplaintResponse)
def update_complaint_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    comp = complaint_service.update_status(db, complaint_id, data.status, notes=data.notes, user_id=user_id, role=role)
    if not comp:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return comp
