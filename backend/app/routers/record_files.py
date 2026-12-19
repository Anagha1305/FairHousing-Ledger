from typing import Literal
from urllib.parse import quote
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.auth.security import get_current_user
from app.audit.service import log_audit_event
from app.config import settings
from app.database import get_db
from app.models import RecordFile, User
from app.routers.applications import get_application
from app.routers.leases import get_lease

router = APIRouter(prefix="/record-files", tags=["Shared record files"])
RecordType = Literal["applications", "leases"]


def get_record(record_type: RecordType, record_id: str, db: Session, user: User):
    if record_type == "applications":
        return get_application(record_id, db, user)
    return get_lease(record_id, db, user)


def file_metadata(item: RecordFile):
    return {"file_id": item.file_id, "filename": item.filename,
            "uploaded_by": item.uploaded_by, "created_at": item.created_at.isoformat()}


@router.get("/{record_type}/{record_id}")
def list_record_files(record_type: RecordType, record_id: str, db: Session = Depends(get_db),
                      user: User = Depends(get_current_user)):
    get_record(record_type, record_id, db, user)
    files = db.query(RecordFile).filter(RecordFile.record_type == record_type,
                                        RecordFile.record_id == record_id).order_by(RecordFile.created_at.desc()).all()
    return [file_metadata(item) for item in files]


@router.post("/{record_type}/{record_id}", status_code=201)
async def add_record_file(record_type: RecordType, record_id: str, file: UploadFile = File(...),
                          db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    get_record(record_type, record_id, db, user)
    filename = (file.filename or "").replace("\\", "/").rsplit("/", 1)[-1]
    if len(filename) > 255 or filename.rsplit(".", 1)[-1].lower() not in {"pdf", "docx", "txt"}:
        raise HTTPException(status_code=415, detail="Choose a PDF, DOCX or TXT file.")
    content = await file.read(settings.MAX_UPLOAD_SIZE_BYTES + 1)
    if not content or len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="The file is empty or exceeds the upload limit.")
    item = RecordFile(file_id=f"FILE-{uuid4().hex}", record_type=record_type, record_id=record_id,
                      filename=filename, content=content, uploaded_by=user.username)
    db.add(item)
    db.commit()
    db.refresh(item)
    log_audit_event(db, action="ADD_RECORD_FILE", entity_type=record_type.upper(), entity_id=record_id,
                    user_id=user.username, role=user.role, metadata={"file_id": item.file_id, "filename": filename})
    return file_metadata(item)


@router.get("/{record_type}/{record_id}/{file_id}/download")
def download_record_file(record_type: RecordType, record_id: str, file_id: str,
                         db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    get_record(record_type, record_id, db, user)
    item = db.query(RecordFile).filter(RecordFile.file_id == file_id, RecordFile.record_type == record_type,
                                      RecordFile.record_id == record_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="File not found.")
    return Response(content=item.content, media_type="application/octet-stream",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(item.filename, safe='')}"})
