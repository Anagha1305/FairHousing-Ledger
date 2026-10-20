from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ApplicationCreate, ApplicationUpdate, ApplicationResponse
from app.services.application_service import application_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/applications", tags=["Applications"])

class DecisionUpdateRequest(BaseModel):
    status: str # Approved, Rejected, Under Review
    reason: Optional[str] = None

@router.get("", response_model=List[ApplicationResponse])
def get_applications(
    tenant_id: Optional[str] = None,
    property_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return application_service.get_all(db, tenant_id=tenant_id, property_id=property_id, status=status)

@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(application_id: str, db: Session = Depends(get_db)):
    app = application_service.get_by_id(db, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "TENANT"
    role = current_user.role if current_user else "TENANT"
    existing = application_service.get_by_id(db, data.application_id)
    if existing:
        raise HTTPException(status_code=400, detail="Application ID already exists")
    return application_service.create(db, data, user_id=user_id, role=role)

@router.put("/{application_id}/decision", response_model=ApplicationResponse)
def update_application_decision(
    application_id: str,
    data: DecisionUpdateRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "MANAGER"
    role = current_user.role if current_user else "MANAGER"
    app = application_service.update_decision(db, application_id, data.status, data.reason, user_id=user_id, role=role)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.delete("/{application_id}", response_model=ApplicationResponse)
def withdraw_application(
    application_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "TENANT"
    role = current_user.role if current_user else "TENANT"
    app = application_service.withdraw(db, application_id, user_id=user_id, role=role)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app
