from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import LandlordCreate, LandlordUpdate, LandlordResponse
from app.services.landlord_service import landlord_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/landlords", tags=["Landlords"])

@router.get("", response_model=List[LandlordResponse])
def get_landlords(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return landlord_service.get_all(db, search=search, status=status)

@router.get("/{landlord_id}", response_model=LandlordResponse)
def get_landlord(landlord_id: str, db: Session = Depends(get_db)):
    landlord = landlord_service.get_by_id(db, landlord_id)
    if not landlord:
        raise HTTPException(status_code=404, detail="Landlord not found")
    return landlord

@router.post("", response_model=LandlordResponse, status_code=status.HTTP_201_CREATED)
def create_landlord(
    data: LandlordCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    existing = landlord_service.get_by_id(db, data.landlord_id)
    if existing:
        raise HTTPException(status_code=400, detail="Landlord ID already exists")
    return landlord_service.create(db, data, user_id=user_id, role=role)

@router.put("/{landlord_id}", response_model=LandlordResponse)
def update_landlord(
    landlord_id: str,
    data: LandlordUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    landlord = landlord_service.update(db, landlord_id, data, user_id=user_id, role=role)
    if not landlord:
        raise HTTPException(status_code=404, detail="Landlord not found")
    return landlord
