import json
import logging
from typing import Any, Dict
from app.config import settings
from app.ai.prompts import SYSTEM_PROMPT

logger = logging.getLogger(__name__)

def analyze_clause(clause: str, number: int, category: str, sources: list, baseline: Dict[str, Any]) -> Dict[str, Any]:
    if not settings.GEMINI_API_KEY or not settings.GEMINI_MODEL:
        raise RuntimeError("Gemini is not configured")
    from google import genai
    from google.genai import types
    client = genai.Client(api_key=settings.GEMINI_API_KEY, http_options={"timeout": 30000})
    payload = {"clause_number": number, "category_hint": category, "original_text": clause,
               "jurisdiction": settings.COMPLIANCE_JURISDICTION, "retrieved_sources": sources, "rule_baseline": baseline,
               "required_fields": ["clause_number", "category", "original_text", "status", "risk_level", "identified_issue", "explanation", "supporting_sources", "recommendation", "confidence", "requires_human_review"]}
    from app.ai.schemas import ClauseResult
    response = client.models.generate_content(model=settings.GEMINI_MODEL, contents=SYSTEM_PROMPT + "\n\nINPUT JSON:\n" + json.dumps(payload), config=types.GenerateContentConfig(response_mime_type="application/json", response_schema=ClauseResult))
    raw = response.text or ""
    try:
        return json.loads(raw)
    except json.JSONDecodeError as exc:
        logger.warning("Gemini returned malformed JSON")
        raise ValueError("Gemini returned an invalid structured response") from exc
