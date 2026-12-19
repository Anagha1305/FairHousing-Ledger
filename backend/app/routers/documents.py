from typing import List, Optional
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import Response
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import DocumentResponse
from app.models import Document, User
from app.services.document_service import document_service
from app.ipfs.client import ipfs_service
from app.auth.security import get_current_user
from app.config import settings

router = APIRouter(prefix="/documents", tags=["Document Management"])

@router.get("", response_model=List[DocumentResponse])
def get_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Document)
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        query = query.filter(Document.uploaded_by == current_user.username)
    return query.order_by(Document.uploaded_at.desc()).all()

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Document).filter(Document.document_id == document_id)
    if current_user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        query = query.filter(Document.uploaded_by == current_user.username)
    doc = query.first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.get("/{document_id}/download")
def download_document(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = get_document(document_id, db, current_user)
    if doc.storage_type != "Local development storage":
        raise HTTPException(status_code=404, detail="The original file is not available in local storage.")
    content = ipfs_service.get_file(f"{doc.record_hash[:12]}_{doc.filename}")
    if content is None:
        raise HTTPException(status_code=404, detail="The original file is no longer available.")
    return Response(content=content, media_type="application/octet-stream",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(doc.filename, safe='')}"})

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    file_type: Optional[str] = Form(None),
    document_type: Optional[str] = Form(None),
    entity_id: Optional[str] = Form(None),
    property_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.username
    role = current_user.role
    resolved_type = document_type or file_type or "LEASE"

    filename = file.filename or "upload"
    extension = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if extension not in {"pdf", "docx", "txt"}:
        raise HTTPException(status_code=415, detail="Only PDF, DOCX, and TXT files are supported.")
    content = await file.read(settings.MAX_UPLOAD_SIZE_BYTES + 1)
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="File is larger than the configured upload limit.")
    result = document_service.upload_and_process(
        db=db,
        filename=filename.rsplit("/", 1)[-1].rsplit("\\", 1)[-1],
        content=content,
        file_type=resolved_type,
        uploaded_by=user_id,
        role=role,
        property_id=property_id or entity_id
    )
    # Ensure top-level fields for frontend display
    if isinstance(result, dict):
        doc = result.get("document")
        if doc and hasattr(doc, "record_hash"):
            result["file_hash"] = doc.record_hash
            result["document_hash"] = doc.record_hash
            result["ipfs_hash"] = doc.ipfs_cid
            result["id"] = doc.document_id
    return result
