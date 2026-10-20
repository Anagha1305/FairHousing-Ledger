from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import TenantCreate, TenantUpdate, TenantResponse
from app.services.tenant_service import tenant_service
from app.auth.security import get_optional_current_user
from app.models import User

router = APIRouter(prefix="/tenants", tags=["Tenants"])

@router.get("", response_model=List[TenantResponse])
def get_tenants(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return tenant_service.get_all(db, search=search, status=status)

@router.get("/{tenant_id}", response_model=TenantResponse)
def get_tenant(tenant_id: str, db: Session = Depends(get_db)):
    tenant = tenant_service.get_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.post("", response_model=TenantResponse, status_code=status.HTTP_201_CREATED)
def create_tenant(
    data: TenantCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    existing = tenant_service.get_by_id(db, data.tenant_id)
    if existing:
        raise HTTPException(status_code=400, detail="Tenant ID already exists")
    return tenant_service.create(db, data, user_id=user_id, role=role)

@router.put("/{tenant_id}", response_model=TenantResponse)
def update_tenant(
    tenant_id: str,
    data: TenantUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    tenant = tenant_service.update(db, tenant_id, data, user_id=user_id, role=role)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.delete("/{tenant_id}", response_model=TenantResponse)
def deactivate_tenant(
    tenant_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    tenant = tenant_service.deactivate(db, tenant_id, user_id=user_id, role=role)
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant
