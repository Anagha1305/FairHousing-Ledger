from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.analytics.service import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db)):
    return analytics_service.get_dashboard_metrics(db)

@router.get("/complaints")
def get_complaint_analytics(db: Session = Depends(get_db)):
    return analytics_service.get_complaint_trends(db)

@router.get("/applications")
def get_application_analytics(db: Session = Depends(get_db)):
    return analytics_service.get_application_approval_analytics(db)

@router.get("/compliance-risk")
def get_compliance_risk_distribution(db: Session = Depends(get_db)):
    return analytics_service.get_compliance_risk_distribution(db)

@router.get("/landlords-fairness")
def get_landlord_fairness(db: Session = Depends(get_db)):
    return analytics_service.get_landlord_fairness_indicators(db)
