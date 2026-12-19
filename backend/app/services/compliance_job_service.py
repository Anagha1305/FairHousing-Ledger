import hashlib
import json
import logging
import uuid
from datetime import datetime

from app.ai.compliance_analyzer import analyze_document
from app.audit.service import log_audit_event
from app.config import settings
from app.database import SessionLocal
from app.models import ComplianceJob, ComplianceReport, Document
from app.nlp.analyzer import analyze_housing_text, extract_text_from_upload

logger = logging.getLogger("fairhousing.compliance_jobs")


def process_compliance_job(job_id: str, content: bytes) -> None:
    """Run one upload analysis in a fresh session after the API response."""
    db = SessionLocal()
    try:
        job = db.query(ComplianceJob).filter(ComplianceJob.job_id == job_id).first()
        if not job:
            logger.error("Compliance job %s disappeared before processing", job_id)
            return
        job.status = "processing"
        job.started_at = datetime.utcnow()
        db.commit()

        text = extract_text_from_upload(job.filename, content)
        if not text:
            raise ValueError("No readable text was found. Scanned PDFs need OCR before they can be checked.")

        analysis = analyze_document(text, allow_external_llm=job.allow_external_llm)
        legacy = analyze_housing_text(text, use_transformer=False)
        digest = hashlib.sha256(content).hexdigest()
        document_id = f"DOC-{uuid.uuid4().hex[:8].upper()}"
        report_id = f"REP-{uuid.uuid4().hex[:8].upper()}"
        review = "Needs Review" if analysis["clauses_requiring_review"] else "Reviewed"
        doc = Document(
            document_id=document_id, filename=job.filename, file_type=job.file_type,
            uploaded_by=job.created_by, record_hash=digest, ipfs_cid=None,
            storage_type="Metadata only (compliance upload)", compliance_status=review,
        )
        report_json = {
            "clauses": analysis["clauses"], "legacy_violations": legacy["violations"],
            "document_hash": digest, "provider": analysis["provider"],
            "model_version": analysis["model_version"], "review_status": review,
            "jurisdiction": settings.COMPLIANCE_JURISDICTION,
        }
        report = ComplianceReport(
            report_id=report_id, document_id=document_id, created_by=job.created_by,
            input_text=text[:2000], risk_level=analysis["risk_level"],
            violations_json=json.dumps(report_json),
            recommendation="Preliminary screening only; human review required.",
            confidence=min((item["confidence"] for item in analysis["clauses"]), default=0.0),
            model_used=analysis["provider"],
        )
        db.add_all([doc, report])
        job.report_id = report_id
        job.status = "completed"
        job.finished_at = datetime.utcnow()
        db.commit()

        try:
            log_audit_event(
                db, action="RUN_COMPLIANCE_ANALYSIS", entity_type="COMPLIANCE_REPORT",
                entity_id=report_id, user_id=job.created_by, role=job.role,
                metadata={"document_hash": digest, "provider": analysis["provider"],
                          "clauses": analysis["total_clauses"]},
            )
        except Exception:
            logger.exception("Could not write audit event for compliance job %s", job_id)
    except ValueError as exc:
        db.rollback()
        job = db.query(ComplianceJob).filter(ComplianceJob.job_id == job_id).first()
        if job:
            job.status = "failed"
            job.error_message = str(exc)
            job.finished_at = datetime.utcnow()
            db.commit()
    except Exception:
        logger.exception("Compliance job %s failed", job_id)
        db.rollback()
        job = db.query(ComplianceJob).filter(ComplianceJob.job_id == job_id).first()
        if job:
            job.status = "failed"
            job.error_message = "Analysis failed. Please try again or contact an administrator."
            job.finished_at = datetime.utcnow()
            db.commit()
    finally:
        db.close()
