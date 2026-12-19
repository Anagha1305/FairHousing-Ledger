from typing import List, Literal
from pydantic import BaseModel, Field

Status = Literal["NO_ISSUE_IDENTIFIED", "NEEDS_REVIEW", "POTENTIALLY_NON_COMPLIANT", "UNABLE_TO_DETERMINE"]

class SupportingSource(BaseModel):
    source_name: str
    section: str
    source_url: str
    relevance: str = ""

class ClauseResult(BaseModel):
    clause_number: int
    category: str
    original_text: str
    status: Status
    risk_level: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"]
    identified_issue: str
    explanation: str
    supporting_sources: List[SupportingSource] = Field(default_factory=list)
    recommendation: str
    confidence: float = Field(ge=0, le=1, description="Evidence sufficiency, not probability a legal conclusion is correct")
    requires_human_review: bool

class AnalysisOutput(BaseModel):
    clauses: List[ClauseResult]
