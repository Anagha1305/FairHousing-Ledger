from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Lease, Complaint, Document, BlockchainRecord, Property
from app.models import User
from app.auth.security import get_current_user

router = APIRouter(prefix="/sdg", tags=["SDG Impact"])

@router.get("/impact")
def get_sdg_impact(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Impact analytics access is limited to staff")
    return {
        "summary": "Prototype activity counts only. The project does not measure or certify progress toward the United Nations Sustainable Development Goals.",
        "indicators": {
            "active_leases": db.query(Lease).filter(Lease.status == "Active").count(),
            "registered_properties": db.query(Property).filter(Property.status != "Inactive").count(),
            "resolved_complaints": db.query(Complaint).filter(Complaint.status == "Resolved").count(),
            "ledger_records": db.query(BlockchainRecord).count(),
            "document_records": db.query(Document).count(),
        },
    }
