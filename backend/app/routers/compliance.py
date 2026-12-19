import uuid
import json
from pathlib import Path
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ComplianceAnalyzeRequest
from app.models import ComplianceJob, ComplianceReport, User
from app.nlp.analyzer import analyze_housing_text
from app.ai.compliance_analyzer import analyze_document
from app.auth.security import get_current_user
from app.audit.service import log_audit_event
from app.config import settings
from app.services.compliance_job_service import process_compliance_job

router = APIRouter(prefix="/compliance", tags=["NLP Legal Compliance"])

class ComplianceReviewUpdate(BaseModel):
    status: str
    note: Optional[str] = Field(default=None, max_length=2000)

@router.post("/analyze")
def analyze_clause_or_text(
    data: ComplianceAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role

    detailed = analyze_document(data.text, allow_external_llm=data.allow_external_llm)
    nlp_result = analyze_housing_text(data.text, use_transformer=False)
    nlp_result["risk"] = detailed["risk_level"]
    nlp_result["recommendation"] = "Preliminary clause screening completed. Human review is required."
    nlp_result["confidence"] = min((c["confidence"] for c in detailed["clauses"]), default=0.0)
    nlp_result["model_used"] = detailed["provider"]
    report_id = f"REP-{uuid.uuid4().hex[:8].upper()}"

    report = ComplianceReport(
        report_id=report_id,
        document_id=data.document_id,
        record_id=data.record_id,
        created_by=user_id,
        input_text=data.text[:1000],
        risk_level=nlp_result["risk"],
        violations_json=json.dumps({"clauses": detailed["clauses"], "legacy_violations": nlp_result["violations"], "provider": detailed["provider"],
                                    "model_version": detailed["model_version"], "review_status": "Needs Review"}),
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
        "disclaimer": "AI-generated analysis is for preliminary screening and educational purposes. It is not a final legal determination. Consult a qualified legal professional.",
        "clauses": detailed["clauses"], "provider": detailed["provider"], "model_version": detailed["model_version"],
        "jurisdiction": detailed["jurisdiction"],
        "total_clauses": detailed["total_clauses"], "clauses_requiring_review": detailed["clauses_requiring_review"]
    }

@router.post("/upload", status_code=202)
async def upload_document_for_compliance(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    file_type: str = Form("Lease Agreement"),
    allow_external_llm: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role

    filename = Path(file.filename or "upload").name
    extension = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if extension not in {"pdf", "docx", "txt"}:
        raise HTTPException(status_code=415, detail="Only PDF, DOCX, and TXT files are supported.")
    content = await file.read(settings.MAX_UPLOAD_SIZE_BYTES + 1)
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="File is larger than the configured upload limit.")
    job_id = f"JOB-{uuid.uuid4().hex}"
    job = ComplianceJob(
        job_id=job_id, created_by=user_id, role=role, filename=filename,
        file_type=file_type, allow_external_llm=allow_external_llm, status="queued",
    )
    db.add(job)
    db.commit()
    background_tasks.add_task(process_compliance_job, job_id, content)
    return {"job_id": job_id, "status": "queued", "filename": filename}


@router.get("/jobs/{job_id}")
def get_compliance_job(
    job_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.query(ComplianceJob).filter(ComplianceJob.job_id == job_id).first()
    if not job or (current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"} and job.created_by != current_user.username):
        raise HTTPException(status_code=404, detail="Compliance job not found")

    result = None
    if job.status == "completed" and job.report_id:
        report = db.query(ComplianceReport).filter(ComplianceReport.report_id == job.report_id).first()
        if report:
            try:
                stored = json.loads(report.violations_json or "{}")
            except (TypeError, ValueError):
                stored = {}
            result = {
                "report_id": report.report_id, "document_id": report.document_id,
                "document_name": job.filename, "document_hash": stored.get("document_hash"),
                "risk_level": report.risk_level, "clauses": stored.get("clauses", []),
                "violations": stored.get("legacy_violations", []),
                "provider": stored.get("provider", report.model_used),
                "model_version": stored.get("model_version"),
                "review_status": stored.get("review_status", "Needs Review"),
                "jurisdiction": stored.get("jurisdiction", settings.COMPLIANCE_JURISDICTION),
                "total_clauses": len(stored.get("clauses", [])),
                "clauses_requiring_review": sum(1 for c in stored.get("clauses", []) if c.get("requires_human_review")),
                "confidence": report.confidence, "recommendation": report.recommendation,
                "model_used": report.model_used, "analysis_timestamp": report.created_at.isoformat(),
                "disclaimer": "AI-generated analysis is for preliminary screening and educational purposes. It is not a final legal determination. Consult a qualified legal professional.",
            }
    return {"job_id": job.job_id, "status": job.status, "filename": job.filename,
            "error": job.error_message, "created_at": job.created_at.isoformat(), "result": result}

@router.get("/reports")
def get_compliance_reports(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(ComplianceReport)
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        query = query.filter(ComplianceReport.created_by == current_user.username)
    reports = query.order_by(ComplianceReport.created_at.desc()).limit(50).all()
    out = []
    for r in reports:
        import ast
        try:
            viols = json.loads(r.violations_json) if r.violations_json and r.violations_json.lstrip().startswith("{") else ast.literal_eval(r.violations_json) if r.violations_json else []
        except Exception:
            viols = []
        out.append({
            "report_id": r.report_id,
            "document_id": r.document_id,
            "record_id": r.record_id,
            "input_text": r.input_text,
            "risk_level": r.risk_level,
            "violations": viols.get("legacy_violations", viols.get("clauses", [])) if isinstance(viols, dict) else viols,
            "clauses": viols.get("clauses", []) if isinstance(viols, dict) else [],
            "document_hash": viols.get("document_hash") if isinstance(viols, dict) else None,
            "provider": viols.get("provider", r.model_used) if isinstance(viols, dict) else r.model_used,
            "model_version": viols.get("model_version") if isinstance(viols, dict) else None,
            "review_status": viols.get("review_status") if isinstance(viols, dict) else "Needs Review",
            "review_note": viols.get("review_note") if isinstance(viols, dict) else None,
            "reviewed_by": viols.get("reviewed_by") if isinstance(viols, dict) else None,
            "reviewed_at": viols.get("reviewed_at") if isinstance(viols, dict) else None,
            "jurisdiction": viols.get("jurisdiction", settings.COMPLIANCE_JURISDICTION) if isinstance(viols, dict) else settings.COMPLIANCE_JURISDICTION,
            "recommendation": r.recommendation,
            "confidence": r.confidence,
            "model_used": r.model_used,
            "created_at": r.created_at.isoformat(),
            "disclaimer": "AI-generated compliance screening. Requires human/legal review."
        })
    return out

@router.patch("/reports/{report_id}/review")
def review_compliance_report(
    report_id: str,
    data: ComplianceReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed = {"Needs Review", "Confirmed", "Dismissed"}
    if data.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Status must be one of: {', '.join(sorted(allowed))}")
    report = db.query(ComplianceReport).filter(ComplianceReport.report_id == report_id).first()
    if not report or (current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"} and report.created_by != current_user.username):
        raise HTTPException(status_code=404, detail="Compliance report not found")
    try:
        record = json.loads(report.violations_json) if report.violations_json else {}
        if not isinstance(record, dict):
            record = {"legacy_violations": record}
    except (TypeError, ValueError):
        record = {}
    reviewed_at = datetime.utcnow().isoformat()
    record.update({"review_status": data.status, "review_note": data.note,
                   "reviewed_by": current_user.username, "reviewed_at": reviewed_at})
    report.violations_json = json.dumps(record)
    db.commit()
    log_audit_event(db, action="REVIEW_COMPLIANCE_REPORT", entity_type="COMPLIANCE_REPORT",
                    entity_id=report_id, user_id=current_user.username, role=current_user.role,
                    metadata={"review_status": data.status})
    return {"report_id": report_id, "review_status": data.status,
            "reviewed_by": current_user.username, "reviewed_at": reviewed_at}
