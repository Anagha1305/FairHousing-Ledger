from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Tenant, Landlord
from app.schemas import UserLogin, UserRegister, UserResponse, TokenResponse
from app.auth.jwt import hash_password, verify_password, create_access_token
from app.auth.security import get_current_user
from app.audit.service import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse)
def register(data: UserRegister, db: Session = Depends(get_db)):
    role = (data.role or "TENANT").upper()
    if role not in {"TENANT", "LANDLORD"}:
        raise HTTPException(status_code=400, detail="Self-registration is available for tenant and landlord accounts only")
    existing = db.query(User).filter((User.username == data.username) | (User.email == data.email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username or email already registered")

    new_user = User(
        username=data.username,
        email=data.email,
        full_name=data.full_name or data.username,
        hashed_password=hash_password(data.password),
        role=role,
        is_active=True
    )
    db.add(new_user)
    if role == "TENANT" and not db.query(Tenant).filter(Tenant.tenant_id == f"TEN-{data.username}").first():
        db.add(Tenant(
            tenant_id=f"TEN-{data.username}",
            name=data.full_name or data.username,
            email=data.email,
            status="Active"
        ))
    if role == "LANDLORD" and not db.query(Landlord).filter(Landlord.landlord_id == f"LAND-{data.username}").first():
        db.add(Landlord(landlord_id=f"LAND-{data.username}", name=data.full_name or data.username, contact=data.email, status="Active"))
    db.commit()
    db.refresh(new_user)

    log_audit_event(
        db,
        action="USER_REGISTER",
        entity_type="USER",
        entity_id=new_user.username,
        user_id=new_user.username,
        role=new_user.role,
        metadata={"email": new_user.email}
    )
    return new_user

@router.post("/login", response_model=TokenResponse)
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()
    if not user or not user.is_active or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": user.username, "role": user.role})

    log_audit_event(
        db,
        action="USER_LOGIN",
        entity_type="USER",
        entity_id=user.username,
        user_id=user.username,
        role=user.role
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user
