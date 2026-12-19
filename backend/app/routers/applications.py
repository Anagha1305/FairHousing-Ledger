from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ApplicationCreate, ApplicationUpdate, ApplicationResponse
from app.services.application_service import application_service
from app.models import User, Property, Landlord
from app.auth.security import get_current_user

router = APIRouter(prefix="/applications", tags=["Applications"])

class DecisionUpdateRequest(BaseModel):
    status: str # Approved, Rejected, Under Review
    reason: Optional[str] = None

@router.put("/{application_id}", response_model=ApplicationResponse)
def update_application(application_id: str, data: ApplicationUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only the landlord or staff can review applications")
    app = application_service.get_by_id(db, application_id)
    if not app: raise HTTPException(status_code=404, detail="Application not found")
    if user.role == "LANDLORD":
        owner = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{user.username}").first()
        if not owner: owner = db.query(Landlord).filter(Landlord.contact == user.email).first()
        prop = db.query(Property).filter(Property.property_id == app.property_id).first()
        if not owner or not prop or prop.owner_id != owner.landlord_id:
            raise HTTPException(status_code=404, detail="Application not found")
    if data.status and data.status not in {"Submitted", "Under Review", "Approved", "Rejected", "Withdrawn"}:
        raise HTTPException(status_code=400, detail="Unsupported application status")
    if data.status:
        return application_service.update_decision(db, application_id, data.status, data.decision_reason, user_id=user.username, role=user.role)
    return app

@router.get("", response_model=List[ApplicationResponse])
def get_applications(
    tenant_id: Optional[str] = None,
    property_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == "TENANT":
        tenant_id = f"TEN-{current_user.username}"
    elif current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        property_ids = [p.property_id for p in db.query(Property.property_id).filter(Property.owner_id == owner.landlord_id).all()] if owner else []
        if not property_ids:
            return []
        if property_id and property_id not in property_ids:
            return []
    elif current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Not authorized")
    if current_user.role == "LANDLORD":
        return application_service.get_all(db, property_id=property_id, status=status, property_ids=property_ids)
    return application_service.get_all(db, tenant_id=tenant_id, property_id=property_id, status=status)

@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(application_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    app = application_service.get_by_id(db, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if current_user.role == "TENANT" and app.tenant_id != f"TEN-{current_user.username}":
        raise HTTPException(status_code=404, detail="Application not found")
    if current_user.role == "LANDLORD":
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        prop = db.query(Property).filter(Property.property_id == app.property_id).first()
        if not owner or not prop or prop.owner_id != owner.landlord_id:
            raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "TENANT":
        raise HTTPException(status_code=403, detail="Only tenant accounts can submit applications")
    if data.request_type not in {"Rent", "Buy"}:
        raise HTTPException(status_code=400, detail="Request type must be Rent or Buy")
    prop = db.query(Property).filter(Property.property_id == data.property_id, Property.status == "Active").first()
    if not prop or (data.request_type == "Rent" and prop.listing_type != "Rent") or (data.request_type == "Buy" and prop.listing_type != "Sell"):
        raise HTTPException(status_code=404, detail="An active matching property listing was not found")
    data = data.copy(update={"tenant_id": f"TEN-{current_user.username}", "status": "Submitted", "decision_date": None, "decision_reason": None})
    user_id, role = current_user.username, current_user.role
    existing = application_service.get_by_id(db, data.application_id)
    if existing:
        raise HTTPException(status_code=400, detail="Application ID already exists")
    return application_service.create(db, data, user_id=user_id, role=role)

@router.put("/{application_id}/decision", response_model=ApplicationResponse)
def update_application_decision(
    application_id: str,
    data: DecisionUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only the landlord or staff can review applications")
    existing_app = application_service.get_by_id(db, application_id)
    if current_user.role == "LANDLORD" and existing_app:
        owner = db.query(Landlord).filter((Landlord.landlord_id == f"LAND-{current_user.username}") | (Landlord.contact == current_user.email)).first()
        prop = db.query(Property).filter(Property.property_id == existing_app.property_id).first()
        if not owner or not prop or prop.owner_id != owner.landlord_id:
            raise HTTPException(status_code=404, detail="Application not found")
    if data.status not in {"Under Review", "Approved", "Rejected"}:
        raise HTTPException(status_code=400, detail="Decision status must be Under Review, Approved, or Rejected")
    user_id, role = current_user.username, current_user.role
    app = application_service.update_decision(db, application_id, data.status, data.reason, user_id=user_id, role=role)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.delete("/{application_id}", response_model=ApplicationResponse)
def withdraw_application(
    application_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "TENANT":
        raise HTTPException(status_code=403, detail="Only tenants can withdraw applications")
    existing_app = application_service.get_by_id(db, application_id)
    if existing_app and existing_app.tenant_id != f"TEN-{current_user.username}":
        raise HTTPException(status_code=404, detail="Application not found")
    user_id, role = current_user.username, current_user.role
    app = application_service.withdraw(db, application_id, user_id=user_id, role=role)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app
