from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ComplaintCreate, ComplaintResponse
from app.services.complaint_service import complaint_service
from app.auth.security import get_current_user
from app.models import User, Landlord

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
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == "TENANT":
        tenant_id, landlord_id = f"TEN-{current_user.username}", None
    elif current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        tenant_id, landlord_id = None, owner.landlord_id if owner else "__no_access__"
    elif current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Not authorized")
    return complaint_service.get_all(db, tenant_id=tenant_id, landlord_id=landlord_id, category=category, status=status)

@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(complaint_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    comp = complaint_service.get_by_id(db, complaint_id)
    if not comp:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if current_user.role == "TENANT" and comp.tenant_id != f"TEN-{current_user.username}":
        raise HTTPException(status_code=404, detail="Complaint not found")
    if current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        if not owner or comp.landlord_id != owner.landlord_id:
            raise HTTPException(status_code=404, detail="Complaint not found")
    return comp

@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def file_complaint(
    data: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id, role = current_user.username, current_user.role
    data = data.copy(update={"status": "Open"})
    if role == "TENANT":
        data = data.copy(update={"tenant_id": f"TEN-{user_id}"})
    elif role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{user_id}") | (Landlord.contact == current_user.email)).first()
        if not owner:
            raise HTTPException(status_code=400, detail="Landlord profile is required to file this complaint")
        data = data.copy(update={"landlord_id": owner.landlord_id})
    elif role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Not authorized to file a complaint")
    existing = complaint_service.get_by_id(db, data.complaint_id)
    if existing:
        raise HTTPException(status_code=400, detail="Complaint ID already exists")
    return complaint_service.create(db, data, user_id=user_id, role=role)

@router.put("/{complaint_id}", response_model=ComplaintResponse)
def update_complaint_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Staff access required to update complaint status")
    if data.status not in {"Open", "Investigating", "Resolved", "Closed"}:
        raise HTTPException(status_code=400, detail="Unsupported complaint status")
    user_id, role = current_user.username, current_user.role
    comp = complaint_service.update_status(db, complaint_id, data.status, notes=data.notes, user_id=user_id, role=role)
    if not comp:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return comp
