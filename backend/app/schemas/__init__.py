from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field

# Auth Schemas
class UserLogin(BaseModel):
    username: str
    password: str

class UserRegister(BaseModel):
    username: str
    email: str
    password: str = Field(min_length=12, max_length=72)
    full_name: Optional[str] = None
    role: Optional[str] = "TENANT"

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str] = None
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Property Schemas
class PropertyBase(BaseModel):
    property_id: str
    address: str
    city: str
    state: str
    country: Optional[str] = "USA"
    property_type: Optional[str] = "Apartment"
    bedrooms: Optional[int] = 1
    bathrooms: Optional[float] = 1.0
    owner_id: Optional[str] = None
    broker_code: Optional[str] = None
    deal_value: Optional[float] = None
    deal_duration: Optional[str] = None
    listing_type: Optional[str] = "Rent"
    monthly_rent_price: Optional[float] = None
    sale_price: Optional[float] = None
    status: Optional[str] = "Active"

class PropertyCreate(PropertyBase):
    pass

class PropertyUpdate(BaseModel):
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[float] = None
    owner_id: Optional[str] = None
    broker_code: Optional[str] = None
    deal_value: Optional[float] = None
    deal_duration: Optional[str] = None
    listing_type: Optional[str] = None
    monthly_rent_price: Optional[float] = None
    sale_price: Optional[float] = None
    status: Optional[str] = None

class PropertyResponse(PropertyBase):
    broker_name: Optional[str] = None
    broker_email: Optional[str] = None
    broker_phone: Optional[str] = None
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Tenant Schemas
class TenantBase(BaseModel):
    tenant_id: str
    name: str
    date_of_birth: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    occupation: Optional[str] = None
    annual_income: Optional[float] = 0.0
    status: Optional[str] = "Active"

class TenantCreate(TenantBase):
    pass

class TenantUpdate(BaseModel):
    name: Optional[str] = None
    date_of_birth: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    occupation: Optional[str] = None
    annual_income: Optional[float] = None
    status: Optional[str] = None

class TenantResponse(TenantBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Landlord Schemas
class LandlordBase(BaseModel):
    landlord_id: str
    name: str
    contact: Optional[str] = None
    rating: Optional[float] = 4.5
    total_properties: Optional[int] = 0
    status: Optional[str] = "Active"

class LandlordCreate(LandlordBase):
    pass

class LandlordUpdate(BaseModel):
    name: Optional[str] = None
    contact: Optional[str] = None
    rating: Optional[float] = None
    total_properties: Optional[int] = None
    status: Optional[str] = None

class LandlordResponse(LandlordBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Lease Schemas
class LeaseBase(BaseModel):
    lease_id: str
    tenant_id: str
    property_id: str
    landlord_id: str
    start_date: str
    end_date: str
    monthly_rent: float
    deposit: float
    broker_code: Optional[str] = None
    deal_value: Optional[float] = None
    deal_duration: Optional[str] = None
    status: Optional[str] = "Active"

class LeaseCreate(LeaseBase):
    pass

class LeaseUpdate(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    monthly_rent: Optional[float] = None
    deposit: Optional[float] = None
    status: Optional[str] = None

class LeaseResponse(LeaseBase):
    id: int
    document_hash: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    blockchain_tx: Optional[str] = None

    class Config:
        from_attributes = True

# Application Schemas
class ApplicationBase(BaseModel):
    application_id: str
    tenant_id: str
    property_id: str
    request_type: Optional[str] = "Rent"
    application_date: str
    status: Optional[str] = "Submitted"
    decision_date: Optional[str] = None
    decision_reason: Optional[str] = None

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    status: Optional[str] = None
    decision_date: Optional[str] = None
    decision_reason: Optional[str] = None

class ApplicationResponse(ApplicationBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Complaint Schemas
class ComplaintBase(BaseModel):
    complaint_id: str
    tenant_id: Optional[str] = None
    landlord_id: Optional[str] = None
    category: str
    description: str
    status: Optional[str] = "Open"

class ComplaintCreate(ComplaintBase):
    pass

class ComplaintUpdate(BaseModel):
    category: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class ComplaintResponse(ComplaintBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Document Schemas
class DocumentResponse(BaseModel):
    id: int
    document_id: str
    filename: str
    file_type: str
    uploaded_by: str
    record_hash: str
    ipfs_cid: Optional[str] = None
    storage_type: str
    compliance_status: str
    property_id: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

# Compliance Schemas
class ViolationClause(BaseModel):
    type: str
    text: str
    explanation: str
    confidence: float

class ComplianceAnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=250_000)
    document_id: Optional[str] = None
    record_id: Optional[str] = None
    allow_external_llm: bool = False

class LegalSource(BaseModel):
    source_name: str
    jurisdiction: str
    section: str
    text: str
    url: str
    effective_date: Optional[str] = None

class ClauseAnalysis(BaseModel):
    clause_number: int
    category: str
    original_text: str
    status: str
    risk_level: str
    identified_issue: str
    explanation: str
    supporting_sources: List[dict] = Field(default_factory=list)
    recommendation: str
    confidence: float = Field(ge=0, le=1)
    requires_human_review: bool

class ComplianceDocumentResult(BaseModel):
    report_id: str
    document_id: str
    document_name: str
    document_hash: str
    analysis_timestamp: datetime
    model_used: str
    model_version: Optional[str] = None
    jurisdiction: str
    total_clauses: int
    clauses_requiring_review: int
    clauses: List[ClauseAnalysis]
    review_status: str
    disclaimer: str

class ComplianceReportResponse(BaseModel):
    report_id: str
    document_id: Optional[str] = None
    record_id: Optional[str] = None
    risk_level: str
    violations: List[ViolationClause]
    recommendation: str
    confidence: float
    model_used: str
    created_at: datetime
    disclaimer: str = "AI-generated compliance screening for educational and decision-support purposes. Requires human/legal review."

# Blockchain & Merkle Schemas
class BlockchainRecordResponse(BaseModel):
    id: int
    record_id: str
    record_type: str
    record_hash: str
    block_number: int
    transaction_hash: str
    actor: str
    previous_record_hash: str
    timestamp: datetime

    class Config:
        from_attributes = True

class MerkleProofRequest(BaseModel):
    record_id: str
    target_hash: Optional[str] = None

class MerkleProofResponse(BaseModel):
    record_id: str
    leaf_hash: str
    root: str
    proof: List[dict]
    is_valid: bool
    status: str

class AuditLogResponse(BaseModel):
    id: int
    audit_id: str
    timestamp: datetime
    user_id: str
    role: str
    action: str
    entity_type: str
    entity_id: str
    ip_address: Optional[str] = None
    metadata_json: Optional[str] = None
    transaction_hash: Optional[str] = None

    class Config:
        from_attributes = True
