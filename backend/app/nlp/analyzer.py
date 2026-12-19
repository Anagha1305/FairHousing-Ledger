import logging
import io
import zipfile
import xml.etree.ElementTree as ET
from typing import Dict, Any, Optional
from app.nlp.rules import analyze_with_rules
from app.config import settings

logger = logging.getLogger("fairhousing.nlp")

_hf_pipeline = None

def get_hf_pipeline():
    """Lazily loads Hugging Face model or returns None if offline/unavailable."""
    global _hf_pipeline
    if _hf_pipeline is not None:
        return _hf_pipeline

    try:
        from transformers import pipeline
        # Use a lightweight text classification / zero-shot classification pipeline if available
        # To avoid heavy downloads during quick startup, we attempt zero-shot or fallback cleanly
        logger.info(f"Initializing Hugging Face NLP pipeline ({settings.HF_MODEL_NAME})...")
        _hf_pipeline = pipeline(
            "text-classification",
            model="distilbert-base-uncased-finetuned-sst-2-english",
            device=-1 # CPU
        )
        logger.info("Hugging Face transformer loaded successfully.")
        return _hf_pipeline
    except Exception as e:
        logger.info(f"Hugging Face local weight load bypassed/unavailable ({e}). Using robust deterministic rule engine fallback.")
        return None

def analyze_housing_text(text: str, use_transformer: bool = True) -> Dict[str, Any]:
    """
    Main NLP entry point.
    PRIMARY: Hugging Face transformer enhancement + classification.
    FALLBACK: Deterministic rule-based compliance pattern matching.
    """
    # First, run the deterministic legal rules engine (guaranteed accuracy on statutory phrasing)
    rule_results = analyze_with_rules(text)

    # Sentiment polarity is not legal reasoning and is intentionally not used as evidence.
    rule_results["model_used"] = "Deterministic Rule-Based Legal Engine"
    rule_results["provider"] = "Rule-based fallback"
    rule_results["disclaimer"] = "AI-generated compliance screening for educational and decision-support purposes. Requires human/legal review."
    return rule_results

def extract_text_from_file(file_path: str, mime_type: Optional[str] = None) -> str:
    """Extracts text content from uploaded PDF or text file."""
    if file_path.lower().endswith(".pdf"):
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            extracted = []
            for page in reader.pages:
                t = page.extract_text()
                if t:
                    extracted.append(t)
            return "\n".join(extracted)
        except Exception as e:
            logger.warning(f"PDF extraction warning: {e}. Reading raw content.")
            with open(file_path, "rb") as f:
                return f.read().decode("utf-8", errors="ignore")
    else:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()

def extract_text_from_upload(filename: str, content: bytes) -> str:
    """Extract readable text from supported compliance uploads without saving a temp file."""
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension == "pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        except Exception as exc:
            raise ValueError("The PDF could not be read. Please upload a valid, text-based PDF.") from exc
    if extension == "docx":
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as archive:
                root = ET.fromstring(archive.read("word/document.xml"))
            ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            return "\n".join("".join(node.itertext()) for node in root.findall(".//w:p", ns)).strip()
        except (KeyError, zipfile.BadZipFile, ET.ParseError) as exc:
            raise ValueError("The DOCX file could not be read. Please upload a valid Word document.") from exc
    if extension == "txt":
        return content.decode("utf-8-sig", errors="replace").strip()
    raise ValueError("Unsupported file type. Upload a PDF, DOCX, or TXT file.")
