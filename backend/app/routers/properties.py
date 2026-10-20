from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import PropertyCreate, PropertyUpdate, PropertyResponse
from app.services.property_service import property_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/properties", tags=["Properties"])

@router.get("", response_model=List[PropertyResponse])
def get_properties(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return property_service.get_all(db, search=search, status=status)

@router.get("/{property_id}", response_model=PropertyResponse)
def get_property(property_id: str, db: Session = Depends(get_db)):
    prop = property_service.get_by_id(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop

@router.post("", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
def create_property(
    data: PropertyCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    existing = property_service.get_by_id(db, data.property_id)
    if existing:
        raise HTTPException(status_code=400, detail="Property ID already exists")
    return property_service.create(db, data, user_id=user_id, role=role)

@router.put("/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: str,
    data: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    prop = property_service.update(db, property_id, data, user_id=user_id, role=role)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop

@router.delete("/{property_id}", response_model=PropertyResponse)
def soft_delete_property(
    property_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    prop = property_service.soft_delete(db, property_id, user_id=user_id, role=role)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop
