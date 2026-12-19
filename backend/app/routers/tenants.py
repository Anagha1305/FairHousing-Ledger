from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import TenantCreate, TenantUpdate, TenantResponse
from app.services.tenant_service import tenant_service
from app.auth.security import get_optional_current_user, get_current_user
from app.models import User

router = APIRouter(prefix="/tenants", tags=["Tenants"])

@router.get("/me", response_model=TenantResponse)
def get_or_create_my_tenant(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "TENANT":
        raise HTTPException(status_code=403, detail="Tenant account required")
    tenant_id = f"TEN-{current_user.username}"
    tenant = tenant_service.get_by_id(db, tenant_id)
    if not tenant:
        tenant = tenant_service.create(db, TenantCreate(tenant_id=tenant_id, name=current_user.full_name or current_user.username, email=current_user.email), user_id=current_user.username, role=current_user.role)
    return tenant

@router.get("", response_model=List[TenantResponse])
def get_tenants(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    return tenant_service.get_all(db, search=search, status=status)

@router.get("/{tenant_id}", response_model=TenantResponse)
def get_tenant(tenant_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"} and tenant_id != f"TEN-{current_user.username}":
        raise HTTPException(status_code=404, detail="Tenant not found")
    tenant = tenant_service.get_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.post("", response_model=TenantResponse, status_code=status.HTTP_201_CREATED)
def create_tenant(
    data: TenantCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    user_id, role = current_user.username, current_user.role
    existing = tenant_service.get_by_id(db, data.tenant_id)
    if existing:
        raise HTTPException(status_code=400, detail="Tenant ID already exists")
    return tenant_service.create(db, data, user_id=user_id, role=role)

@router.put("/{tenant_id}", response_model=TenantResponse)
def update_tenant(
    tenant_id: str,
    data: TenantUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    user_id, role = current_user.username, current_user.role
    tenant = tenant_service.update(db, tenant_id, data, user_id=user_id, role=role)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.delete("/{tenant_id}", response_model=TenantResponse)
def deactivate_tenant(
    tenant_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in {"ADMIN", "MANAGER"}:
        raise HTTPException(status_code=403, detail="Staff access required")
    user_id, role = current_user.username, current_user.role
    tenant = tenant_service.deactivate(db, tenant_id, user_id=user_id, role=role)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant
