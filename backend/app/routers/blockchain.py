from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import BlockchainRecord
from app.schemas import BlockchainRecordResponse
from app.blockchain.client import blockchain_service, calculate_record_hash
from app.auth.security import get_current_user
from app.models import User

router = APIRouter(prefix="/blockchain", tags=["Blockchain Explorer"])

class VerifyRequest(BaseModel):
    record_id: str
    candidate_data: Dict[str, Any]

class TamperSimulateRequest(BaseModel):
    record_id: str
    tampered_field: str # e.g. "rent", "address", "tenant_id"
    tampered_value: Any

@router.get("/records", response_model=List[BlockchainRecordResponse])
def get_blockchain_records(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return db.query(BlockchainRecord).order_by(BlockchainRecord.block_number.desc()).all()

@router.get("/records/{record_id}", response_model=BlockchainRecordResponse)
def get_record(record_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    record = db.query(BlockchainRecord).filter(BlockchainRecord.record_id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Blockchain record not found")
    return record

@router.post("/verify")
def verify_record(data: VerifyRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    return blockchain_service.verify_record_integrity(db, data.record_id, data.candidate_data)

@router.post("/simulate-tampering")
def simulate_tampering(data: TamperSimulateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_staff(user)
    """
    Educational Tamper Detection Simulation:
    Demonstrates the mathematical certainty of immutable blockchain hashing.
    """
    record = db.query(BlockchainRecord).filter(BlockchainRecord.record_id == data.record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Record {data.record_id} not found in blockchain ledger")

    # Baseline original state
    baseline_sample = {
        "record_id": record.record_id,
        "record_type": record.record_type,
        "actor": record.actor
    }
    original_hash = record.record_hash

    # Modified state
    modified_sample = baseline_sample.copy()
    modified_sample[data.tampered_field] = data.tampered_value
    modified_hash = calculate_record_hash(modified_sample)

    is_valid = (modified_hash.lower() == original_hash.lower())

    return {
        "record_id": record.record_id,
        "record_type": record.record_type,
        "original_blockchain_hash": original_hash,
        "modified_state_hash": modified_hash,
        "tampered_field": data.tampered_field,
        "tampered_value": data.tampered_value,
        "block_number": record.block_number,
        "transaction_hash": record.transaction_hash,
        "is_integrity_valid": is_valid,
        "status": "TAMPER_DETECTED" if not is_valid else "VERIFIED",
        "explanation": (
            "Cryptographic failure: Modifying even a single character radically shifts the SHA-256 digest (avalanche effect). "
            "Because the on-chain ledger is append-only and cryptographically sealed, unauthorized modifications are immediately detected."
        )
    }

def require_staff(user: User):
    if user.role not in {"ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Ledger explorer access is limited to staff")
