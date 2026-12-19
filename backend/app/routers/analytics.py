from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import extract, func
from app.database import get_db
from app.analytics.service import analytics_service
from app.auth.security import get_current_user
from app.models import User, BlockchainRecord, Lease

router = APIRouter(prefix="/analytics", tags=["Analytics"])

def require_staff(user: User):
    if user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Analytics access is limited to staff")

def monthly_counts(db: Session, timestamp_column, status_filter=None):
    current = datetime.utcnow()
    month_index = current.year * 12 + current.month - 6
    start_year, start_month = month_index // 12, month_index % 12 + 1
    start = datetime(start_year, start_month, 1)
    query = db.query(extract("year", timestamp_column), extract("month", timestamp_column), func.count())
    query = query.filter(timestamp_column >= start)
    if status_filter is not None:
        query = query.filter(status_filter)
    rows = query.group_by(extract("year", timestamp_column), extract("month", timestamp_column)).all()
    counts = {f"{int(y):04d}-{int(m):02d}": int(count) for y, m, count in rows}
    return [{"month": f"{((month_index + offset) // 12):04d}-{((month_index + offset) % 12) + 1:02d}",
             "count": counts.get(f"{((month_index + offset) // 12):04d}-{((month_index + offset) % 12) + 1:02d}", 0)}
            for offset in range(6)]

@router.get("/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    risk = analytics_service.get_compliance_risk_distribution(db)
    applications = analytics_service.get_application_approval_analytics(db)
    application_counts = [{"status": key, "count": applications[field]} for key, field in [
        ("Approved", "approved"), ("Rejected", "rejected"), ("Under Review", "underReview")
    ]]
    blockchain = monthly_counts(db, BlockchainRecord.timestamp)
    leases_created = monthly_counts(db, Lease.created_at)
    leases_ended = monthly_counts(db, Lease.updated_at, Lease.status.in_(["Terminated", "Completed"]))
    return {
        "metrics": analytics_service.get_dashboard_metrics(db),
        "complaint_trends": [{"month": item["month"], "count": item["complaints"]} for item in analytics_service.get_complaint_trends(db)["trends"]],
        "risk_distribution": [{"name": item["risk"].title(), "value": item["count"]} for item in risk],
        "application_rates": application_counts,
        "fairness_indicators": [],
        "fairness_note": "No composite fairness score is shown. This prototype does not yet have representative samples or validated comparison methods.",
        "blockchain_activity": [{"month": item["month"], "tx": item["count"]} for item in blockchain],
        "lease_activity": [{"month": created["month"], "created": created["count"], "terminated": ended["count"]}
                           for created, ended in zip(leases_created, leases_ended)],
    }

@router.get("/complaints")
def get_complaint_analytics(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return analytics_service.get_complaint_trends(db)

@router.get("/applications")
def get_application_analytics(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return analytics_service.get_application_approval_analytics(db)

@router.get("/compliance-risk")
def get_compliance_risk_distribution(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return analytics_service.get_compliance_risk_distribution(db)

@router.get("/landlords-fairness")
def get_landlord_fairness(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return analytics_service.get_landlord_fairness_indicators(db)
