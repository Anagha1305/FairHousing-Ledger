import logging
import hashlib
import json
from pathlib import Path
from typing import List, Optional
from app.config import settings

logger = logging.getLogger(__name__)

def embed_texts(texts: List[str]) -> Optional[List[List[float]]]:
    if not settings.GEMINI_API_KEY:
        return None
    try:
        from google import genai
        model = settings.GEMINI_EMBEDDING_MODEL
        cache_path = Path(settings.LEGAL_EMBEDDINGS_CACHE)
        try:
            cache = json.loads(cache_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            cache = {}
        keys = [hashlib.sha256((model + "\n" + text).encode("utf-8")).hexdigest() for text in texts]
        missing_positions = [i for i, key in enumerate(keys) if key not in cache]
        if missing_positions:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            missing_texts = [texts[i] for i in missing_positions]
            response = client.models.embed_content(model=model, contents=missing_texts)
            embeddings = response.embeddings or []
            if len(embeddings) != len(missing_positions):
                raise ValueError("Embedding response count did not match request")
            for i, embedding in zip(missing_positions, embeddings):
                cache[keys[i]] = list(embedding.values)
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            temp_path = cache_path.with_suffix(cache_path.suffix + ".tmp")
            temp_path.write_text(json.dumps(cache), encoding="utf-8")
            temp_path.replace(cache_path)
        return [cache[key] for key in keys]
    except Exception as exc:
        logger.info("Gemini embeddings unavailable; keyword retrieval will be used (%s)", type(exc).__name__)
        return None
