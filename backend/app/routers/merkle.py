from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import BlockchainRecord
from app.models import User
from app.auth.security import get_current_user
from app.merkle.tree import MerkleTree, sha256_hash

router = APIRouter(prefix="/merkle", tags=["Merkle Explorer"])

def require_ledger_access(user: User):
    if user.role not in {"LANDLORD", "ADMIN", "MANAGER", "AUDITOR"}:
        raise HTTPException(status_code=403, detail="Merkle audit access is not enabled for this role")

def get_live_tree(db: Session) -> MerkleTree:
    records = db.query(BlockchainRecord).order_by(BlockchainRecord.id.asc()).all()
    if records:
        leaf_hashes = [r.record_hash for r in records]
    else:
        # Initial reference dataset leaves
        leaf_hashes = [
            sha256_hash("LEASE001_PROP001_1200"),
            sha256_hash("LEASE002_PROP002_1500"),
            sha256_hash("PROP001_101_GREEN_ST"),
            sha256_hash("DOC001_STANDARD_LEASE")
        ]
    return MerkleTree(leaf_hashes)

class MerkleProofReq(BaseModel):
    record_id: Optional[str] = None
    target_hash: Optional[str] = None

class MerkleVerifyReq(BaseModel):
    leaf_hash: str
    proof: List[Dict[str, str]]
    expected_root: str

class MerkleTamperReq(BaseModel):
    record_id: str
    tampered_hash: Optional[str] = None

@router.get("/root")
def get_merkle_root(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_ledger_access(user)
    tree = get_live_tree(db)
    return {
        "root": tree.get_root(),
        "leaf_count": len(tree.leaf_hashes),
        "levels": len(tree.levels)
    }

@router.get("/tree")
def get_merkle_tree_structure(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_ledger_access(user)
    tree = get_live_tree(db)
    records = db.query(BlockchainRecord).order_by(BlockchainRecord.id.asc()).all()
    record_map = {r.record_hash: {"id": r.record_id, "type": r.record_type, "block": r.block_number} for r in records}

    structure = tree.get_tree_structure()
    # Enrich leaves with record IDs
    for leaf in structure["leaves"]:
        h = leaf["hash"]
        if h in record_map:
            leaf["recordId"] = record_map[h]["id"]
            leaf["recordType"] = record_map[h]["type"]
            leaf["blockNumber"] = record_map[h]["block"]
        else:
            leaf["recordId"] = f"TX{leaf['index'] + 1001}"
            leaf["recordType"] = "TRANSACTION"
            leaf["blockNumber"] = 1540 + leaf["index"]

    return structure

@router.post("/proof")
def get_merkle_proof(data: MerkleProofReq, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_ledger_access(user)
    tree = get_live_tree(db)
    target_hash = data.target_hash

    if not target_hash and data.record_id:
        record = db.query(BlockchainRecord).filter(BlockchainRecord.record_id == data.record_id).first()
        if record:
            target_hash = record.record_hash

    if not target_hash and tree.leaf_hashes:
        target_hash = tree.leaf_hashes[0]

    proof = tree.generate_proof(target_hash)
    root = tree.get_root()
    is_valid = MerkleTree.verify_proof(target_hash, proof, root)

    return {
        "target_hash": target_hash,
        "record_id": data.record_id,
        "merkle_root": root,
        "proof": proof,
        "is_valid": is_valid,
        "status": "VERIFIED" if is_valid else "TAMPER_DETECTED"
    }

@router.post("/verify")
def verify_merkle_proof(data: MerkleVerifyReq, user: User = Depends(get_current_user)):
    require_ledger_access(user)
    is_valid = MerkleTree.verify_proof(data.leaf_hash, data.proof, data.expected_root)
    return {
        "leaf_hash": data.leaf_hash,
        "expected_root": data.expected_root,
        "is_valid": is_valid,
        "status": "VERIFIED" if is_valid else "TAMPER_DETECTED",
        "message": "Cryptographic Merkle proof matches root." if is_valid else "Merkle audit path failed! Data has been modified."
    }

@router.post("/simulate-tamper")
def simulate_merkle_tamper(data: MerkleTamperReq, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    require_ledger_access(user)
    tree = get_live_tree(db)
    record = db.query(BlockchainRecord).filter(BlockchainRecord.record_id == data.record_id).first()
    original_hash = record.record_hash if record else tree.leaf_hashes[0]

    tampered_hash = data.tampered_hash or (original_hash[:-4] + "dead")
    proof = tree.generate_proof(original_hash)
    root = tree.get_root()

    # Original verification
    original_valid = MerkleTree.verify_proof(original_hash, proof, root)
    # Tampered verification
    tampered_valid = MerkleTree.verify_proof(tampered_hash, proof, root)

    return {
        "record_id": data.record_id,
        "original_leaf_hash": original_hash,
        "original_verification": "VERIFIED" if original_valid else "FAILED",
        "tampered_leaf_hash": tampered_hash,
        "tampered_verification": "TAMPER_DETECTED" if not tampered_valid else "VERIFIED",
        "merkle_root": root,
        "proof": proof,
        "explanation": "Changing even a single bit in a leaf hash causes parent node reconstruction to diverge from the published Merkle Root."
    }
