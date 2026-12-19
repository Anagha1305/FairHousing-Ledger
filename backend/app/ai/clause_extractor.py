import re
from typing import List

def extract_clauses(text: str) -> List[str]:
    """Split on numbered headings and paragraph boundaries while preserving wording."""
    normalized = text.replace("\r", "\n")
    normalized = re.sub(r"(?m)^\s*Page\s+\d+\s*$", "", normalized, flags=re.I)
    # Ignore repeated page furniture from extracted PDFs.
    normalized = re.sub(r"(?mi)^\s*FAIRHOUSING DEMO\s*\|\s*SAMPLE\s*-\s*NOT A LEGAL DOCUMENT\s*$", "", normalized)
    # Common clause numbering (1., 1.1, Section 2) begins a new clause.
    numbered_heading = r"(?m)^\s*(?:(?:section|clause)\s+\d+(?:\.\d+)*|\d+(?:\.\d+)*[.)])\s+[A-Z]"
    has_numbered = re.search(numbered_heading, normalized, flags=re.I) is not None
    chunks = re.split(r"(?m)(?=^\s*(?:(?:section|clause)\s+\d+(?:\.\d+)*|\d+(?:\.\d+)*[.)])\s+[A-Z])", normalized, flags=re.I)
    if has_numbered:
        # Cover page metadata and party details are context, not numbered clauses.
        first_clause = next((i for i, chunk in enumerate(chunks) if re.match(numbered_heading, chunk, flags=re.I)), len(chunks))
        chunks = chunks[first_clause:]
    clauses = []
    for chunk in chunks:
        for part in re.split(r"\n\s*\n+", chunk):
            value = re.sub(r"[ \t]+", " ", part).strip()
            if value:
                clauses.append(value)
    return clauses or ([text.strip()] if text.strip() else [])
