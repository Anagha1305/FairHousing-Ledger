from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import LeaseCreate, LeaseResponse
from app.services.lease_service import lease_service
from app.auth.security import get_current_user
from app.models import User, Lease, LeaseExitRequest, Tenant, Landlord
from app.auth.security import get_current_user

router = APIRouter(prefix="/leases", tags=["Leases"])

class LeaseRenewRequest(BaseModel):
    new_end_date: str
    new_rent: Optional[float] = None

class LeaseTerminateRequest(BaseModel):
    reason: Optional[str] = "Terminated by mutual agreement"

class ExitRequestCreate(BaseModel):
    requested_move_out_date: str
    reason: Optional[str] = None

class ExitRequestReview(BaseModel):
    status: str

def landlord_id_for(user: User, db: Session) -> Optional[str]:
    if user.role != "LANDLORD": return None
    landlord = db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{user.username}").first()
    if not landlord: landlord = db.query(Landlord).filter(Landlord.contact == user.email).first()
    if not landlord:
        landlord = Landlord(landlord_id=f"LAND-{user.username}", name=user.full_name or user.username, contact=user.email)
        db.add(landlord); db.commit(); db.refresh(landlord)
    return landlord.landlord_id if landlord else None

def enforce_lease_access(lease, user: Optional[User], db: Session):
    if not user: return
    if user.role == "TENANT" and lease.tenant_id != f"TEN-{user.username}":
        raise HTTPException(status_code=404, detail="Lease not found")
    if user.role == "LANDLORD" and lease.landlord_id != landlord_id_for(user, db):
        raise HTTPException(status_code=404, detail="Lease not found")
    if user.role not in {"TENANT", "LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Not authorized")

@router.get("/exit-requests")
def get_exit_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(LeaseExitRequest).join(Lease)
    if user.role == "TENANT":
        query = query.filter(LeaseExitRequest.tenant_id == f"TEN-{user.username}")
    elif user.role == "LANDLORD":
        landlord_id = landlord_id_for(user, db)
        if not landlord_id: return []
        query = query.filter(Lease.landlord_id == landlord_id)
    elif user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Not authorized")
    return [{"id": r.id, "lease_id": r.lease_id, "tenant_id": r.tenant_id, "property_id": r.lease.property_id, "requested_move_out_date": r.requested_move_out_date, "reason": r.reason, "status": r.status, "created_at": r.created_at} for r in query.order_by(LeaseExitRequest.created_at.desc()).all()]

@router.post("/{lease_id}/exit-request")
def create_exit_request(lease_id: str, data: ExitRequestCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role != "TENANT": raise HTTPException(status_code=403, detail="Only tenants can request to leave a property")
    tenant_id = f"TEN-{user.username}"
    tenant = db.query(Tenant).filter(Tenant.tenant_id == tenant_id).first()
    lease = lease_service.get_by_id(db, lease_id)
    if not tenant or not lease or lease.tenant_id != tenant_id: raise HTTPException(status_code=404, detail="Active lease not found")
    if lease.status != "Active": raise HTTPException(status_code=400, detail="Only an active lease can be ended")
    pending = db.query(LeaseExitRequest).filter(LeaseExitRequest.lease_id == lease.lease_id, LeaseExitRequest.status == "Pending").first()
    if pending: raise HTTPException(status_code=400, detail="A move-out request is already pending")
    req = LeaseExitRequest(lease_id=lease.lease_id, tenant_id=tenant_id, requested_move_out_date=data.requested_move_out_date, reason=data.reason, status="Pending")
    db.add(req); db.commit(); db.refresh(req)
    return {"id": req.id, "lease_id": req.lease_id, "tenant_id": req.tenant_id, "requested_move_out_date": req.requested_move_out_date, "reason": req.reason, "status": req.status}

@router.put("/exit-requests/{request_id}")
def review_exit_request(request_id: int, data: ExitRequestReview, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in {"LANDLORD", "ADMIN", "MANAGER"}: raise HTTPException(status_code=403, detail="Only the landlord or staff can review move-out requests")
    if data.status not in {"Approved", "Rejected"}: raise HTTPException(status_code=400, detail="Status must be Approved or Rejected")
    req = db.query(LeaseExitRequest).filter(LeaseExitRequest.id == request_id).first()
    if not req: raise HTTPException(status_code=404, detail="Move-out request not found")
    lease = lease_service.get_by_id(db, req.lease_id)
    landlord_id = landlord_id_for(user, db)
    if landlord_id and lease.landlord_id != landlord_id: raise HTTPException(status_code=404, detail="Move-out request not found")
    if req.status != "Pending": raise HTTPException(status_code=400, detail="This request has already been reviewed")
    req.status = data.status; req.reviewed_at = datetime.utcnow()
    db.commit()
    if data.status == "Approved":
        if req.requested_move_out_date > datetime.utcnow().strftime("%Y-%m-%d"):
            lease.end_date = req.requested_move_out_date
            lease.status = "Move-out Approved"
            db.commit()
        else:
            lease_service.terminate(db, lease.lease_id, "Landlord approved tenant move-out", user_id=user.username, role=user.role)
    db.refresh(req)
    return {"id": req.id, "lease_id": req.lease_id, "status": req.status, "reviewed_at": req.reviewed_at}

@router.get("", response_model=List[LeaseResponse])
def get_leases(
    tenant_id: Optional[str] = None,
    landlord_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    due = db.query(Lease).filter(Lease.status == "Move-out Approved", Lease.end_date <= today).all()
    for item in due:
        lease_service.terminate(db, item.lease_id, "Approved move-out date reached", user_id="SYSTEM", role="SYSTEM")
    if current_user.role not in {"TENANT", "LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}: raise HTTPException(status_code=403, detail="Not authorized")
    if current_user.role == "TENANT": tenant_id = f"TEN-{current_user.username}"
    if current_user.role == "LANDLORD": landlord_id = landlord_id_for(current_user, db)
    return lease_service.get_all(db, tenant_id=tenant_id, landlord_id=landlord_id, status=status)

@router.get("/{lease_id}")
def get_lease(lease_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lease = lease_service.get_by_id(db, lease_id)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    enforce_lease_access(lease, current_user, db)
    return lease

@router.post("", status_code=status.HTTP_201_CREATED)
def create_lease(
    data: LeaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Only the landlord or staff can create leases")
    if current_user.role == "LANDLORD":
        data = data.copy(update={"landlord_id": landlord_id_for(current_user, db)})
    existing = lease_service.get_by_id(db, data.lease_id)
    if existing:
        raise HTTPException(status_code=400, detail="Lease ID already exists")
    return lease_service.create(db, data, user_id=user_id, role=role)

@router.put("/{lease_id}")
def update_lease(
    lease_id: str,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role
    lease_record = lease_service.get_by_id(db, lease_id)
    if lease_record: enforce_lease_access(lease_record, current_user, db)
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}: raise HTTPException(status_code=403, detail="Only the landlord or staff can edit lease terms")
    lease = lease_service.update(db, lease_id, data, user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease

@router.put("/{lease_id}/renew")
def renew_lease(
    lease_id: str,
    data: LeaseRenewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    lease_record = lease_service.get_by_id(db, lease_id)
    if not lease_record: raise HTTPException(status_code=404, detail="Lease not found")
    enforce_lease_access(lease_record, current_user, db)
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}: raise HTTPException(status_code=403, detail="Only the landlord or staff can renew leases")
    user_id = current_user.username
    role = current_user.role
    lease = lease_service.renew(db, lease_id, data.new_end_date, data.new_rent, user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease

@router.post("/{lease_id}/terminate")
def terminate_lease(
    lease_id: str,
    data: LeaseTerminateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role
    lease_record = lease_service.get_by_id(db, lease_id)
    if lease_record: enforce_lease_access(lease_record, current_user, db)
    if current_user.role not in {"LANDLORD", "ADMIN", "MANAGER"}: raise HTTPException(status_code=403, detail="Tenants must submit a move-out request for landlord approval")
    lease = lease_service.terminate(db, lease_id, data.reason or "Terminated", user_id=user_id, role=role)
    if not lease:
        raise HTTPException(status_code=404, detail="Lease not found")
    return lease
