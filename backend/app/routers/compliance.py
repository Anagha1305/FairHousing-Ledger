import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ComplianceAnalyzeRequest, ComplianceReportResponse
from app.models import ComplianceReport, User
from app.nlp.analyzer import analyze_housing_text, extract_text_from_file
from app.auth.security import get_current_user, get_optional_current_user
from app.audit.service import log_audit_event
from app.services.document_service import document_service

router = APIRouter(prefix="/compliance", tags=["NLP Legal Compliance"])

@router.post("/analyze")
def analyze_clause_or_text(
    data: ComplianceAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ANONYMOUS"
    role = current_user.role if current_user else "USER"

    nlp_result = analyze_housing_text(data.text)
    report_id = f"REP-{uuid.uuid4().hex[:8].upper()}"

    report = ComplianceReport(
        report_id=report_id,
        document_id=data.document_id,
        record_id=data.record_id,
        input_text=data.text[:1000],
        risk_level=nlp_result["risk"],
        violations_json=str(nlp_result["violations"]),
        recommendation=nlp_result["recommendation"],
        confidence=nlp_result["confidence"],
        model_used=nlp_result.get("model_used", "Hugging Face + Rule Fallback")
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    log_audit_event(
        db,
        action="RUN_COMPLIANCE_ANALYSIS",
        entity_type="COMPLIANCE_REPORT",
        entity_id=report_id,
        user_id=user_id,
        role=role,
        metadata={"risk": nlp_result["risk"], "violations_count": len(nlp_result["violations"])}
    )

    return {
        "report_id": report.report_id,
        "document_id": data.document_id,
        "record_id": data.record_id,
        "risk_level": nlp_result["risk"],
        "violations": nlp_result["violations"],
        "recommendation": nlp_result["recommendation"],
        "confidence": nlp_result["confidence"],
        "model_used": nlp_result.get("model_used"),
        "created_at": report.created_at.isoformat(),
        "disclaimer": "AI-generated compliance screening for educational and decision-support purposes. Requires human/legal review."
    }

@router.post("/upload")
async def upload_document_for_compliance(
    file: UploadFile = File(...),
    file_type: str = Form("Lease Agreement"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"

    content = await file.read()
    result = document_service.upload_and_process(
        db=db,
        filename=file.filename,
        content=content,
        file_type=file_type,
        uploaded_by=user_id,
        role=role
    )
    return result

@router.get("/reports")
def get_compliance_reports(db: Session = Depends(get_db)):
    reports = db.query(ComplianceReport).order_by(ComplianceReport.created_at.desc()).limit(50).all()
    out = []
    for r in reports:
        import ast
        try:
            viols = ast.literal_eval(r.violations_json) if r.violations_json else []
        except Exception:
            viols = []
        out.append({
            "report_id": r.report_id,
            "document_id": r.document_id,
            "record_id": r.record_id,
            "input_text": r.input_text,
            "risk_level": r.risk_level,
            "violations": viols,
            "recommendation": r.recommendation,
            "confidence": r.confidence,
            "model_used": r.model_used,
            "created_at": r.created_at.isoformat(),
            "disclaimer": "AI-generated compliance screening. Requires human/legal review."
        })
    return out
