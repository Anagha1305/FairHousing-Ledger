from datetime import datetime
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import (
    Property, Tenant, Landlord, Lease, Application,
    Complaint, Document, ComplianceReport, BlockchainRecord, AuditLog
)

class AnalyticsService:
    """Calculates live analytics, dashboard cards, and experimental fairness indicators from database records."""

    @staticmethod
    def get_dashboard_metrics(db: Session) -> Dict[str, Any]:
        total_properties = db.query(Property).filter(Property.status != "Inactive").count()
        active_leases = db.query(Lease).filter(Lease.status == "Active").count()
        registered_tenants = db.query(Tenant).filter(Tenant.status != "Deactivated").count()
        registered_landlords = db.query(Landlord).filter(Landlord.status != "Inactive").count()
        open_complaints = db.query(Complaint).filter(Complaint.status.in_(["Open", "Investigating"])).count()
        compliance_violations = db.query(ComplianceReport).filter(ComplianceReport.risk_level.in_(["HIGH", "CRITICAL"])).count()
        blockchain_blocks = db.query(BlockchainRecord).count()
        display_blocks = blockchain_blocks
        verified_documents = db.query(Document).count()

        return {
            "totalProperties": total_properties,
            "activeLeases": active_leases,
            "registeredTenants": registered_tenants,
            "registeredLandlords": registered_landlords,
            "openComplaints": open_complaints,
            "complianceViolations": compliance_violations,
            "blockchainBlocks": display_blocks,
            "verifiedDocuments": verified_documents,
            "timestamp": datetime.utcnow().isoformat()
        }

    @staticmethod
    def get_complaint_trends(db: Session) -> List[Dict[str, Any]]:
        # Categories breakdown
        cats = db.query(Complaint.category, func.count(Complaint.id)).group_by(Complaint.category).all()
        categories_data = [{"category": c[0], "count": c[1]} for c in cats]

        # Monthly trends
        current = datetime.utcnow()
        month_index = current.year * 12 + current.month - 6
        start_year, start_month = month_index // 12, month_index % 12 + 1
        start = datetime(start_year, start_month, 1)
        rows = db.query(func.extract("year", Complaint.created_at), func.extract("month", Complaint.created_at), func.count(Complaint.id)).filter(
            Complaint.created_at >= start
        ).group_by(
            func.extract("year", Complaint.created_at), func.extract("month", Complaint.created_at)
        ).all()
        monthly_map = {f"{int(year):04d}-{int(month):02d}": int(count) for year, month, count in rows if year and month}
        trends = [{"month": k, "complaints": v} for k, v in sorted(monthly_map.items())]
        return {"trends": trends, "byCategory": categories_data}

    @staticmethod
    def get_application_approval_analytics(db: Session) -> Dict[str, Any]:
        total = db.query(Application).count()
        approved = db.query(Application).filter(Application.status == "Approved").count()
        rejected = db.query(Application).filter(Application.status == "Rejected").count()
        under_review = db.query(Application).filter(Application.status.in_(["Submitted", "Under Review"])).count()

        approval_rate = round((approved / total * 100), 1) if total > 0 else 0.0

        return {
            "total": total,
            "approved": approved,
            "rejected": rejected,
            "underReview": under_review,
            "approvalRate": approval_rate,
            "regionalRates": [],
            "regionalRatesNote": "Regional outcomes are not reported because the current records do not support a reliable geographic comparison."
        }

    @staticmethod
    def get_compliance_risk_distribution(db: Session) -> List[Dict[str, Any]]:
        reports = db.query(ComplianceReport.risk_level, func.count(ComplianceReport.id)).group_by(ComplianceReport.risk_level).all()
        risk_map = {"LOW": 0, "MEDIUM": 0, "HIGH": 0, "CRITICAL": 0}
        for level, count in reports:
            if level in risk_map:
                risk_map[level] = count

        return [
            {"risk": "LOW", "count": risk_map["LOW"], "color": "#10B981"},
            {"risk": "MEDIUM", "count": risk_map["MEDIUM"], "color": "#F59E0B"},
            {"risk": "HIGH", "count": risk_map["HIGH"], "color": "#EF4444"},
            {"risk": "CRITICAL", "count": risk_map["CRITICAL"], "color": "#991B1B"},
        ]

    @staticmethod
    def get_landlord_fairness_indicators(db: Session) -> List[Dict[str, Any]]:
        """
        Calculates experimental landlord fairness analytical measures.
        DISCLAIMER: This indicator is an experimental analytical measure derived from available
        application and complaint data. It is not a legal determination and may be affected by
        incomplete or biased sample sizes.
        """
        landlords = db.query(Landlord).all()
        results = []

        for land in landlords:
            # Applications for properties owned by this landlord
            props = [p.property_id for p in land.properties]
            total_apps = db.query(Application).filter(Application.property_id.in_(props)).count() if props else 0
            approved_apps = db.query(Application).filter(Application.property_id.in_(props), Application.status == "Approved").count() if props else 0
            complaints_count = db.query(Complaint).filter(Complaint.landlord_id == land.landlord_id).count()

            app_rate = round(approved_apps / total_apps * 100, 1) if total_apps > 0 else None

            results.append({
                "landlordId": land.landlord_id,
                "name": land.name,
                "rating": land.rating,
                "totalProperties": land.total_properties,
                "totalApplications": total_apps,
                "approvalRate": round(app_rate, 1),
                "complaintsCount": complaints_count,
                "sampleSize": total_apps + complaints_count,
                "status": land.status,
                "disclaimer": "Raw counts only. No fairness score is calculated because this data lacks the context and safeguards needed for a reliable comparison."
            })

        return results

analytics_service = AnalyticsService()
