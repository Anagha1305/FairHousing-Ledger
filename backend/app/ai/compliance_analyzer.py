import re
from typing import Any, Dict, List
from app.config import settings
from app.nlp.rules import analyze_with_rules
from app.ai.clause_extractor import extract_clauses
from app.ai.gemini_service import analyze_clause
from app.ai.rag_service import retrieve
from app.ai.schemas import ClauseResult

CATEGORIES = {
 "Security Deposit": r"deposit|security",
 "Rent and Rent Increase": r"rent|increase|escalat",
 "Maintenance": r"maint|repair|habitability|plumb|heat",
 "Termination": r"terminat|vacat|end of lease|renew",
 "Eviction": r"evict|lockout|possession|forcible",
 "Subletting": r"sublet|sub-lease|assign(?:ment)?",
 "Notice Period": r"notice|days' notice|written notice",
 "Penalties": r"penalt|late fee|forfeit|fine",
 "Landlord Responsibilities": r"landlord|owner|lessor",
 "Tenant Responsibilities": r"tenant|lessee|occupant",
 "Dispute Resolution": r"dispute|arbitrat|mediat|court|jurisdiction",
}

def _category(text: str) -> str:
    for name, pattern in CATEGORIES.items():
        if re.search(pattern, text, re.I): return name
    return "Other"

def _fallback(clause: str, number: int, category: str, sources: list) -> ClauseResult:
    baseline = analyze_with_rules(clause)
    violations = baseline["violations"]
    if violations:
        top = violations[0]
        risk = {"CRITICAL":"HIGH", "HIGH":"HIGH", "MEDIUM":"MEDIUM"}.get(top["severity"], "LOW")
        status = "NEEDS_REVIEW"
        issue = top["type"].replace("_", " ").title() + ": " + top["text"]
        explanation = "A known screening pattern was matched. This is a preliminary flag, not a legal conclusion."
        recommendation = "Have a qualified professional review this wording against the requirements for the relevant jurisdiction."
        confidence = 0.55
    elif sources:
        risk, status, issue = "LOW", "NO_ISSUE_IDENTIFIED", "No known rule pattern was identified."
        explanation, recommendation, confidence = "The available retrieved provisions do not show an evident issue in this clause; the review is not exhaustive.", "Have the complete agreement reviewed in context.", 0.35
    else:
        risk, status, issue = "UNKNOWN", "UNABLE_TO_DETERMINE", "No verified legal source was available for this clause."
        explanation, recommendation, confidence = "The rule-based screen found no known pattern and the configured knowledge base has no verified matching provision.", "Seek qualified review for this clause and jurisdiction.", 0.15
    supporting = [{"source_name": s.get("source_name", ""), "section": s.get("section", ""),
                   "source_url": s.get("source_url", ""),
                   "relevance": "Retrieved for context; the rule-based fallback does not determine legal applicability."}
                  for s in sources]
    return ClauseResult(clause_number=number, category=category, original_text=clause, status=status,
       risk_level=risk, identified_issue=issue, explanation=explanation,
       supporting_sources=supporting, recommendation=recommendation, confidence=confidence, requires_human_review=True)

def analyze_document(text: str, allow_external_llm: bool = False) -> Dict[str, Any]:
    clauses = extract_clauses(text)
    output: List[ClauseResult] = []
    used_gemini = False
    used_rag = False
    for number, clause in enumerate(clauses, 1):
        category = _category(clause)
        sources = retrieve(clause, allow_remote_embeddings=allow_external_llm)
        used_rag = used_rag or bool(sources)
        baseline = analyze_with_rules(clause)
        result = None
        if allow_external_llm and settings.LLM_PROVIDER.lower() == "gemini" and settings.GEMINI_API_KEY:
            try:
                candidate = analyze_clause(clause, number, category, sources, baseline)
                # Enforce exact clause identity and reject any citations not retrieved.
                allowed = {(x.get("source_name"), x.get("section"), x.get("source_url")) for x in sources}
                candidate["supporting_sources"] = [s for s in candidate.get("supporting_sources", []) if (s.get("source_name"), s.get("section"), s.get("source_url")) in allowed]
                candidate["clause_number"] = number
                candidate["original_text"] = clause
                candidate["requires_human_review"] = True
                candidate["category"] = candidate.get("category") if candidate.get("category") in list(CATEGORIES) + ["Other"] else category
                result = ClauseResult.model_validate(candidate)
                used_gemini = True
            except Exception:
                if not settings.ENABLE_LLM_FALLBACK:
                    raise
                result = None
        output.append(result or _fallback(clause, number, category, sources))
    provider = "Gemini + RAG" if used_gemini and used_rag else "Gemini without RAG" if used_gemini else "Rule-based fallback"
    return {"clauses": [x.model_dump() for x in output], "provider": provider,
            "model_version": settings.GEMINI_MODEL if used_gemini else "Deterministic Legal Rule Parser",
            "jurisdiction": settings.COMPLIANCE_JURISDICTION,
            "total_clauses": len(output), "clauses_requiring_review": sum(x.requires_human_review for x in output),
            "risk_level": "HIGH" if any(x.risk_level in ("HIGH","CRITICAL") for x in output) else "MEDIUM" if any(x.risk_level == "MEDIUM" for x in output) else "LOW" if output and all(x.risk_level == "LOW" for x in output) else "UNKNOWN"}
