import re
from typing import List, Dict, Any

COMPLIANCE_PATTERNS = [
    {
        "type": "FAMILY_STATUS_DISCRIMINATION",
        "category": "Fair Housing Violation",
        "severity": "HIGH",
        "patterns": [
            r"no\s+(children|kids)",
            r"families\s+with\s+children\s+not\s+allowed",
            r"not\s+suitable\s+for\s+(children|families|kids)",
            r"adults\s+only",
            r"single\s+(occupants|tenants)\s+preferred",
            r"no\s+strollers",
            r"children\s+must\s+not",
            r"unsuitable\s+for\s+minors"
        ],
        "explanation": "Restricting families with children or expressing preference for adults-only violates the Fair Housing Act regarding familial status protection.",
        "base_confidence": 0.96,
        "recommendation": "Remove restrictions against families with children. Housing providers cannot exclude or establish separate standards for families with minors."
    },
    {
        "type": "DISABILITY_DISCRIMINATION",
        "category": "Accessibility & Accommodation Violation",
        "severity": "CRITICAL",
        "patterns": [
            r"no\s+(service\s+animals?|assistance\s+animals?|support\s+animals?)",
            r"pets?\s+policy\s+applies\s+to\s+service\s+animals?",
            r"fee\s+for\s+(assistance|service|support)\s+animal",
            r"must\s+be\s+able\s+to\s+walk\s+stairs",
            r"no\s+(wheelchairs?|mobility\s+devices?)",
            r"refusal\s+to\s+accommodate"
        ],
        "explanation": "Federal and state fair housing statutes mandate reasonable accommodations for persons with disabilities, including exemption of service/assistance animals from pet restrictions and fees.",
        "base_confidence": 0.97,
        "recommendation": "Update lease to explicitly permit reasonable modifications and assistance animals without discriminatory pet deposits or surcharges."
    },
    {
        "type": "RELIGIOUS_DISCRIMINATION",
        "category": "Protected Class Violation",
        "severity": "HIGH",
        "patterns": [
            r"must\s+attend\s+church",
            r"religious\s+holidays?\s+observance",
            r"inquiry\s+about\s+religious",
            r"christian\s+tenants?\s+preferred",
            r"no\s+(halal|kosher)\s+cooking",
            r"preferred\s+faith"
        ],
        "explanation": "Inquiring about religious beliefs or establishing preferences based on faith violates Title VIII of the Civil Rights Act.",
        "base_confidence": 0.95,
        "recommendation": "Eliminate religious inquiries and preferences from lease documents and tenant screening procedures."
    },
    {
        "type": "RACIAL_OR_NATIONAL_ORIGIN_BIAS",
        "category": "Civil Rights Violation",
        "severity": "CRITICAL",
        "patterns": [
            r"native\s+english\s+speakers?\s+only",
            r"no\s+foreigners",
            r"us\s+citizens?\s+only",
            r"preferred\s+nationality",
            r"undesirable\s+community",
            r"applicants\s+from\s+particular\s+community"
        ],
        "explanation": "Language restrictions and citizenship mandates not required by federal housing programs constitute unlawful discrimination based on race or national origin.",
        "base_confidence": 0.98,
        "recommendation": "Remove language or national origin criteria. Screen applicants solely on neutral, non-discriminatory financial and rental history criteria."
    },
    {
        "type": "ILLEGAL_EVICTION_CLAUSE",
        "category": "Due Process & Tenant Rights",
        "severity": "CRITICAL",
        "patterns": [
            r"evict\s+tenant\s+without\s+notice",
            r"immediate\s+lockout",
            r"landlord\s+may\s+evict\s+without\s+court",
            r"waiver\s+of\s+statutory\s+notice",
            r"self-help\s+eviction",
            r"terminate\s+without\s+written\s+notice",
            r"immediate\s+forfeiture\s+of\s+possession"
        ],
        "explanation": "Statutory law guarantees procedural due process. Landlords cannot waive mandatory written notice periods or conduct self-help evictions or lockouts without judicial order.",
        "base_confidence": 0.98,
        "recommendation": "Revise eviction terms to comply with statutory court proceedings and mandatory notice timelines (e.g. 30/60-day written cure or quit notice)."
    },
    {
        "type": "EXCESSIVE_PENALTY_CLAUSE",
        "category": "Unconscionable Contract Term",
        "severity": "HIGH",
        "patterns": [
            r"penalty\s+(of|fee)\s+\$?[3-9][0-9]{3}",
            r"penalty\s+fee\s+of\s+\$5000",
            r"forfeit\s+entire\s+deposit\s+regardless",
            r"arbitrary\s+penalty",
            r"non-refundable\s+security\s+deposit",
            r"late\s+fee\s+exceeding\s+20%"
        ],
        "explanation": "Excessive liquidation fees disproportionate to actual landlord damages are typically deemed unenforceable punitive penalties by housing courts.",
        "base_confidence": 0.92,
        "recommendation": "Cap liquidated damages to reasonable re-letting costs or standard statutory limits (e.g. 1-2 months rent upon mutual mitigation)."
    },
    {
        "type": "WAIVER_OF_HABITABILITY",
        "category": "Statutory Habitability Violation",
        "severity": "HIGH",
        "patterns": [
            r"tenant\s+waives\s+warranty\s+of\s+habitability",
            r"as-is\s+without\s+landlord\s+repair\s+obligation",
            r"landlord\s+not\s+responsible\s+for\s+(heat|water|plumbing)",
            r"tenant\s+responsible\s+for\s+all\s+structural\s+repairs"
        ],
        "explanation": "The implied warranty of habitability is non-waivable in residential leases. Landlords must maintain structural integrity, plumbing, heating, and weatherproofing.",
        "base_confidence": 0.94,
        "recommendation": "Acknowledge landlord statutory repair obligations for essential building services and habitability standards."
    },
    {
        "type": "MISSING_MANDATORY_DISCLOSURES",
        "category": "Disclosure Deficiency",
        "severity": "MEDIUM",
        "patterns": [
            r"lead-based\s+paint\s+omitted",
            r"missing\s+deposit\s+bank\s+disclosure",
            r"undisclosed\s+utility\s+split"
        ],
        "explanation": "Residential leases typically require mandatory lead paint hazard disclosures (pre-1978 buildings) and disclosure of the financial institution holding the security deposit.",
        "base_confidence": 0.88,
        "recommendation": "Include statutory disclosure addendums and state-mandated tenant rights informational notices."
    }
]

def analyze_with_rules(text: str) -> Dict[str, Any]:
    """Analyzes text with legal rule patterns."""
    text_lower = text.lower()
    detected_violations = []

    for item in COMPLIANCE_PATTERNS:
        for pattern in item["patterns"]:
            match = re.search(pattern, text_lower)
            if match:
                detected_violations.append({
                    "type": item["type"],
                    "text": match.group(0),
                    "explanation": item["explanation"],
                    "confidence": item["base_confidence"],
                    "severity": item["severity"],
                    "recommendation": item["recommendation"]
                })
                break # Avoid duplicate hits per rule category

    if not detected_violations:
        return {
            "risk": "LOW",
            "violations": [],
            "recommendation": "No discriminatory or unlawful clauses detected. Lease terms appear standard.",
            "confidence": 0.99,
            "engine": "Deterministic Legal Rule Parser"
        }

    # Determine highest risk
    severities = [v["severity"] for v in detected_violations]
    if "CRITICAL" in severities:
        overall_risk = "CRITICAL"
    elif "HIGH" in severities:
        overall_risk = "HIGH"
    elif "MEDIUM" in severities:
        overall_risk = "MEDIUM"
    else:
        overall_risk = "LOW"

    # Overall recommendation combines top items
    recommendations = [v["recommendation"] for v in detected_violations]
    combined_rec = " | ".join(recommendations[:2])

    avg_conf = sum(v["confidence"] for v in detected_violations) / len(detected_violations)

    return {
        "risk": overall_risk,
        "violations": detected_violations,
        "recommendation": combined_rec,
        "confidence": round(avg_conf, 2),
        "engine": "Deterministic Legal Rule Parser"
    }
