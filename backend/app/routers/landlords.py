from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import LandlordCreate, LandlordUpdate, LandlordResponse
from app.services.landlord_service import landlord_service
from app.auth.security import get_current_user
from app.models import User, Landlord as LandlordModel
from app.auth.security import get_current_user

router = APIRouter(prefix="/landlords", tags=["Landlords"])

@router.get("/me", response_model=LandlordResponse)
def get_or_create_my_landlord(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "LANDLORD":
        raise HTTPException(status_code=403, detail="Landlord account required")
    landlord = db.query(LandlordModel).filter(LandlordModel.landlord_id == f"LAND-{current_user.username}").first()
    if not landlord:
        landlord = db.query(LandlordModel).filter(LandlordModel.contact == current_user.email).first()
    if not landlord:
        landlord = landlord_service.create(db, LandlordCreate(landlord_id=f"LAND-{current_user.username}", name=current_user.full_name or current_user.username, contact=current_user.email), user_id=current_user.username, role=current_user.role)
    return landlord

@router.get("", response_model=List[LandlordResponse])
def get_landlords(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    return landlord_service.get_all(db, search=search, status=status)

@router.get("/{landlord_id}", response_model=LandlordResponse)
def get_landlord(landlord_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"} and landlord_id != f"LAND-{current_user.username}":
        raise HTTPException(status_code=404, detail="Landlord not found")
    landlord = landlord_service.get_by_id(db, landlord_id)
    if not landlord:
        raise HTTPException(status_code=404, detail="Landlord not found")
    return landlord

@router.post("", response_model=LandlordResponse, status_code=status.HTTP_201_CREATED)
def create_landlord(
    data: LandlordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    user_id, role = current_user.username, current_user.role
    existing = landlord_service.get_by_id(db, data.landlord_id)
    if existing:
        raise HTTPException(status_code=400, detail="Landlord ID already exists")
    return landlord_service.create(db, data, user_id=user_id, role=role)

@router.put("/{landlord_id}", response_model=LandlordResponse)
def update_landlord(
    landlord_id: str,
    data: LandlordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"} and landlord_id != f"LAND-{current_user.username}":
        raise HTTPException(status_code=403, detail="You can only edit your landlord profile")
    user_id, role = current_user.username, current_user.role
    landlord = landlord_service.update(db, landlord_id, data, user_id=user_id, role=role)
    if not landlord:
        raise HTTPException(status_code=404, detail="Landlord not found")
    return landlord
