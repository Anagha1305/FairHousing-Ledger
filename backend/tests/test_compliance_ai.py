import io
import zipfile

from app.ai.clause_extractor import extract_clauses
from app.ai.compliance_analyzer import analyze_document
from app.ai import compliance_analyzer
from app.ai.rag_service import retrieve
from app.config import settings
from app.nlp.analyzer import extract_text_from_upload


def test_extracts_numbered_agreement_clauses_without_changing_text():
    text = "1. Rent\nTenant pays rent monthly.\n\n2. Deposit\nLandlord returns the deposit."
    clauses = extract_clauses(text)
    assert len(clauses) == 2
    assert clauses[0].startswith("1. Rent")
    assert "Landlord returns the deposit." in clauses[1]


def test_unsupported_claim_without_verified_kb_is_unable_to_determine(monkeypatch):
    monkeypatch.setattr(settings, "ENABLE_RAG", True)
    monkeypatch.setattr(settings, "LEGAL_KNOWLEDGE_BASE", "")
    result = analyze_document("1. Dispute resolution\nDisputes follow the legal process required.")
    assert result["provider"] == "Rule-based fallback"
    assert result["clauses"][0]["status"] == "UNABLE_TO_DETERMINE"
    assert result["clauses"][0]["supporting_sources"] == []


def test_known_pattern_uses_rule_fallback_and_requires_human_review():
    result = analyze_document("1. Eviction\nLandlord may evict without court or notice.")
    clause = result["clauses"][0]
    assert clause["status"] == "NEEDS_REVIEW"
    assert clause["requires_human_review"] is True
    assert clause["supporting_sources"] == []


def test_keyword_rag_returns_nothing_for_empty_knowledge_base(monkeypatch):
    monkeypatch.setattr(settings, "ENABLE_RAG", True)
    monkeypatch.setattr(settings, "LEGAL_KNOWLEDGE_BASE", "")
    assert retrieve("security deposit") == []


def test_invalid_upload_type_is_rejected():
    try:
        extract_text_from_upload("lease.exe", b"not a lease")
    except ValueError as exc:
        assert "Unsupported file type" in str(exc)
    else:
        raise AssertionError("Unsupported upload should have failed")


def test_docx_text_extraction():
    document_xml = b'''<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>1. Rent clause</w:t></w:r></w:p></w:body></w:document>'''
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("word/document.xml", document_xml)
    assert extract_text_from_upload("lease.docx", buffer.getvalue()) == "1. Rent clause"


def test_malformed_gemini_output_falls_back_to_rules(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(settings, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "ENABLE_LLM_FALLBACK", True)
    monkeypatch.setattr(compliance_analyzer, "analyze_clause", lambda *args: {"bad": "payload"})
    result = analyze_document("1. Rent\nTenant pays rent monthly.", allow_external_llm=True)
    assert result["provider"] == "Rule-based fallback"
    assert result["clauses"][0]["status"] == "UNABLE_TO_DETERMINE"

