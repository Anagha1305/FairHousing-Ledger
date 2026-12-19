import json
import logging
import re
from pathlib import Path
from typing import Any, Dict, List
from app.config import settings
from app.ai.embedding_service import embed_texts

logger = logging.getLogger(__name__)

def _entries() -> List[Dict[str, Any]]:
    path = Path(settings.LEGAL_KNOWLEDGE_BASE) if settings.LEGAL_KNOWLEDGE_BASE else Path(__file__).resolve().parents[1] / "data" / "legal_knowledge_base.json"
    try:
        entries = json.loads(path.read_text(encoding="utf-8"))
        return [x for x in entries if x.get("verified") is True and x.get("jurisdiction", "").lower() == settings.COMPLIANCE_JURISDICTION.lower()]
    except FileNotFoundError:
        return []
    except Exception as exc:
        logger.warning("Legal knowledge base could not be loaded (%s)", type(exc).__name__)
        return []

def retrieve(clause: str, limit: int = 4, allow_remote_embeddings: bool = False) -> List[Dict[str, Any]]:
    entries = _entries()
    if not settings.ENABLE_RAG or not entries:
        return []
    # Keyword retrieval is deterministic and safe. Embeddings improve ranking when available;
    # vectors are intentionally computed on demand for this small prototype KB.
    query_vecs = embed_texts([clause]) if allow_remote_embeddings else None
    docs = [" ".join([e.get("source_name", ""), e.get("section", ""), e.get("legal_text", "")]) for e in entries]
    doc_vecs = embed_texts(docs) if query_vecs else None
    if query_vecs and doc_vecs:
        q = query_vecs[0]
        def cosine(v):
            dot = sum(a*b for a,b in zip(q,v)); na=sum(a*a for a in q)**0.5; nb=sum(b*b for b in v)**0.5
            return dot/(na*nb) if na and nb else 0
        ranked = sorted(zip(entries, doc_vecs), key=lambda pair: cosine(pair[1]), reverse=True)
        return [e for e,v in ranked[:limit] if cosine(v) >= 0.25]
    tokens = set(re.findall(r"[a-z]{3,}", clause.lower()))
    ranked = sorted(entries, key=lambda e: len(tokens & set(re.findall(r"[a-z]{3,}", (e.get("legal_text", "") + " " + e.get("section", "")).lower()))), reverse=True)
    return [e for e in ranked[:limit] if tokens & set(re.findall(r"[a-z]{3,}", e.get("legal_text", "").lower()))]
