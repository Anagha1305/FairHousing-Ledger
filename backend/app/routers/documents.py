from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import DocumentResponse
from app.models import Document, User
from app.services.document_service import document_service
from app.auth.security import get_optional_current_user

router = APIRouter(prefix="/documents", tags=["Document Management"])

@router.get("", response_model=List[DocumentResponse])
def get_documents(db: Session = Depends(get_db)):
    return document_service.get_all(db)

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, db: Session = Depends(get_db)):
    doc = document_service.get_by_id(db, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    file_type: Optional[str] = Form(None),
    document_type: Optional[str] = Form(None),
    entity_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    user_id = current_user.username if current_user else "ADMIN"
    role = current_user.role if current_user else "ADMIN"
    resolved_type = document_type or file_type or "LEASE"

    content = await file.read()
    result = document_service.upload_and_process(
        db=db,
        filename=file.filename,
        content=content,
        file_type=resolved_type,
        uploaded_by=user_id,
        role=role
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
