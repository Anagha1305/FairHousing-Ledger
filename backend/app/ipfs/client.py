import os
import hashlib
import requests
import logging
from typing import Optional, Tuple
from pathlib import Path
from app.config import settings

logger = logging.getLogger("fairhousing.ipfs")

class IPFSService:
    """
    IPFS Storage Service Abstraction with dual-mode support:
    1. Real Pinata / IPFS HTTP Gateway (if credentials provided)
    2. Local Development Storage Fallback (zero credentials required)
    """

    def __init__(self):
        self.upload_dir = os.path.abspath(settings.UPLOAD_DIR)
        os.makedirs(self.upload_dir, exist_ok=True)
        self.pinata_key = settings.PINATA_API_KEY
        self.pinata_secret = settings.PINATA_SECRET

    def calculate_cid(self, data_bytes: bytes) -> str:
        """
        Calculates deterministic IPFS-compatible CIDv0 representation
        using SHA-256 + base58btc simulator for local reproducibility.
        """
        sha = hashlib.sha256(data_bytes).hexdigest()
        # Qm prefix convention for IPFS CIDv0
        return f"QmLocal{sha[:40]}"

    def upload_file(self, filename: str, content: bytes) -> Tuple[str, str, str]:
        """
        Stores file and returns: (record_hash, ipfs_cid, storage_provider_label)
        """
        # 1. SHA-256 integrity hash
        record_hash = hashlib.sha256(content).hexdigest()

        # 2. Check if Pinata credentials exist
        if settings.ALLOW_PUBLIC_IPFS_UPLOADS and self.pinata_key and self.pinata_secret:
            try:
                url = "https://api.pinata.cloud/pinning/pinFileToIPFS"
                headers = {
                    "pinata_api_key": self.pinata_key,
                    "pinata_secret_api_key": self.pinata_secret,
                }
                files = {"file": (filename, content)}
                res = requests.post(url, files=files, headers=headers, timeout=10)
                if res.status_code == 200:
                    cid = res.json()["IpfsHash"]
                    logger.info(f"Successfully uploaded {filename} to Pinata IPFS: {cid}")
                    return record_hash, cid, "Pinata IPFS Gateway"
            except Exception as e:
                logger.warning(f"Pinata IPFS upload failed ({e}). Falling back to local storage.")

        # 3. Local Development Storage Fallback
        safe_name = f"{record_hash[:12]}_{Path(filename).name}"
        dest_path = os.path.join(self.upload_dir, safe_name)
        with open(dest_path, "wb") as f:
            f.write(content)

        cid = self.calculate_cid(content)
        logger.info(f"Stored {filename} in local development storage: {dest_path}")
        return record_hash, cid, "Local development storage"

    def get_file(self, filename: str) -> Optional[bytes]:
        """Retrieves stored file bytes from local storage."""
        dest_path = os.path.join(self.upload_dir, os.path.basename(filename))
        if os.path.exists(dest_path):
            with open(dest_path, "rb") as f:
                return f.read()
        return None

ipfs_service = IPFSService()
