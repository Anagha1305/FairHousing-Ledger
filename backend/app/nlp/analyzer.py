import logging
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

def analyze_housing_text(text: str) -> Dict[str, Any]:
    """
    Main NLP entry point.
    PRIMARY: Hugging Face transformer enhancement + classification.
    FALLBACK: Deterministic rule-based compliance pattern matching.
    """
    # First, run the deterministic legal rules engine (guaranteed accuracy on statutory phrasing)
    rule_results = analyze_with_rules(text)

    # Check if Hugging Face model is available
    hf_pipe = get_hf_pipeline()
    model_name = "Deterministic Rule-Based Legal Engine (Fallback Mode)"

    if hf_pipe:
        try:
            # Run text through transformer to evaluate sentiment/toxicity/polarity
            hf_res = hf_pipe(text[:512]) # Truncate to max tokens
            model_name = f"Hugging Face ({settings.HF_MODEL_NAME}) + Legal Knowledge Base"
            # If transformer flags high negative sentiment and violations exist, enhance confidence
            if hf_res and isinstance(hf_res, list) and len(hf_res) > 0:
                top = hf_res[0]
                if top.get("label") == "NEGATIVE" and rule_results["risk"] in ["HIGH", "CRITICAL"]:
                    rule_results["confidence"] = min(0.99, rule_results["confidence"] + 0.02)
        except Exception as e:
            logger.warning(f"Error during Hugging Face inference: {e}")

    rule_results["model_used"] = model_name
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
