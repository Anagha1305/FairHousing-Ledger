import uuid
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models import Document, ComplianceReport
from app.ipfs.client import ipfs_service
from app.nlp.analyzer import analyze_housing_text, extract_text_from_upload
from app.audit.service import log_audit_event
from app.blockchain.client import blockchain_service

class DocumentService:
    @staticmethod
    def get_all(db: Session) -> List[Document]:
        return db.query(Document).order_by(Document.uploaded_at.desc()).all()

    @staticmethod
    def get_by_id(db: Session, document_id: str) -> Optional[Document]:
        return db.query(Document).filter(Document.document_id == document_id).first()

    @staticmethod
    def upload_and_process(
        db: Session,
        filename: str,
        content: bytes,
        file_type: str = "Lease Agreement",
        uploaded_by: str = "ADMIN",
        role: str = "ADMIN",
        property_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Executes document lifecycle:
        1. Calculate SHA-256 & store (IPFS / local storage fallback)
        2. Extract text & run NLP compliance screening
        3. Save compliance report
        4. Commit record to blockchain ledger
        5. Generate audit log
        """
        doc_id = f"DOC-{uuid.uuid4().hex[:8].upper()}"

        # Validate and extract the document before saving it.
        text = extract_text_from_upload(filename, content)
        if not text:
            raise ValueError("No readable text was found. Scanned PDFs need OCR before they can be checked.")

        # 1. Storage & Hashing
        record_hash, ipfs_cid, storage_type = ipfs_service.upload_file(filename, content)

        # 2. Text Extraction & NLP Analysis
        # File checks use the rules engine without downloading or initializing a transformer.
        nlp_result = analyze_housing_text(text, use_transformer=False)

        compliance_status = "Compliant" if nlp_result["risk"] == "LOW" else "Flagged - Needs Review"

        # Save document metadata
        doc = Document(
            document_id=doc_id,
            filename=filename,
            file_type=file_type,
            uploaded_by=uploaded_by,
            record_hash=record_hash,
            ipfs_cid=ipfs_cid,
            storage_type=storage_type,
            compliance_status=compliance_status,
            property_id=property_id
        )
        db.add(doc)

        # 3. Save Compliance Report
        report_id = f"REP-{uuid.uuid4().hex[:8].upper()}"
        report = ComplianceReport(
            report_id=report_id,
            document_id=doc_id,
            created_by=uploaded_by,
            input_text=text[:2000], # excerpt
            risk_level=nlp_result["risk"],
            violations_json=str(nlp_result["violations"]),
            recommendation=nlp_result["recommendation"],
            confidence=nlp_result["confidence"],
            model_used=nlp_result.get("model_used", "Hugging Face + Rule Fallback")
        )
        db.add(report)
        db.commit()
        db.refresh(doc)

        # 4. Commit to blockchain
        bc_record = blockchain_service.commit_record(
            db=db,
            record_id=doc.document_id,
            record_type="DOCUMENT",
            record_data={"doc_id": doc.document_id, "hash": record_hash, "cid": ipfs_cid},
            actor=role
        )

        # 5. Audit Event
        log_audit_event(
            db,
            action="UPLOAD_DOCUMENT",
            entity_type="DOCUMENT",
            entity_id=doc.document_id,
            user_id=uploaded_by,
            role=role,
            metadata={"filename": filename, "risk": nlp_result["risk"], "cid": ipfs_cid},
            transaction_hash=bc_record.transaction_hash
        )

        return {
            "document": doc,
            "compliance": nlp_result,
            "blockchain": {
                "blockNumber": bc_record.block_number,
                "transactionHash": bc_record.transaction_hash,
                "recordHash": bc_record.record_hash
            }
        }

document_service = DocumentService()
