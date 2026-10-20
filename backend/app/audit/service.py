import uuid
import json
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models import AuditLog

def log_audit_event(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: str,
    user_id: str = "SYSTEM",
    role: str = "ADMIN",
    metadata: Optional[Dict[str, Any]] = None,
    ip_address: str = "127.0.0.1",
    transaction_hash: Optional[str] = None
) -> AuditLog:
    """Logs a system action to the immutable audit trail."""
    audit_id = f"AUD-{uuid.uuid4().hex[:8].upper()}"
    metadata_str = json.dumps(metadata) if metadata else None

    entry = AuditLog(
        audit_id=audit_id,
        timestamp=datetime.utcnow(),
        user_id=user_id,
        role=role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        ip_address=ip_address,
        metadata_json=metadata_str,
        transaction_hash=transaction_hash
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
