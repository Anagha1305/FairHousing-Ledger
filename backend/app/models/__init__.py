from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey, LargeBinary, Index
from sqlalchemy.orm import relationship, deferred
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="TENANT", nullable=False) # ADMIN, MANAGER, LANDLORD, TENANT, AUDITOR
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Landlord(Base):
    __tablename__ = "landlords"

    id = Column(Integer, primary_key=True, index=True)
    landlord_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    contact = Column(String(100), nullable=True)
    rating = Column(Float, default=4.5)
    total_properties = Column(Integer, default=0)
    status = Column(String(20), default="Active") # Active, Inactive
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    properties = relationship("Property", back_populates="landlord")
    leases = relationship("Lease", back_populates="landlord")
    complaints = relationship("Complaint", back_populates="landlord")

class Tenant(Base):
    __tablename__ = "tenants"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    date_of_birth = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    occupation = Column(String(100), nullable=True)
    annual_income = Column(Float, default=0.0)
    status = Column(String(20), default="Active") # Active, Deactivated
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    leases = relationship("Lease", back_populates="tenant")
    applications = relationship("Application", back_populates="tenant")
    complaints = relationship("Complaint", back_populates="tenant")

class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(String(50), unique=True, index=True, nullable=False)
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=False)
    country = Column(String(50), default="USA")
    property_type = Column(String(50), default="Apartment")
    bedrooms = Column(Integer, default=1)
    bathrooms = Column(Float, default=1.0)
    owner_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=True)
    broker_code = Column(String(50), nullable=True)
    deal_value = Column(Float, nullable=True)
    deal_duration = Column(String(50), nullable=True)
    listing_type = Column(String(20), default="Rent", nullable=False)
    monthly_rent_price = Column(Float, nullable=True)
    sale_price = Column(Float, nullable=True)
    status = Column(String(20), default="Active") # Active, Inactive, Rented
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    landlord = relationship("Landlord", back_populates="properties")
    leases = relationship("Lease", back_populates="property")
    applications = relationship("Application", back_populates="property")

class Lease(Base):
    __tablename__ = "leases"

    id = Column(Integer, primary_key=True, index=True)
    lease_id = Column(String(50), unique=True, index=True, nullable=False)
    tenant_id = Column(String(50), ForeignKey("tenants.tenant_id"), nullable=False)
    property_id = Column(String(50), ForeignKey("properties.property_id"), nullable=False)
    landlord_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=False)
    start_date = Column(String(20), nullable=False)
    end_date = Column(String(20), nullable=False)
    monthly_rent = Column(Float, nullable=False)
    deposit = Column(Float, nullable=False)
    broker_code = Column(String(50), nullable=True)
    deal_value = Column(Float, nullable=True)
    deal_duration = Column(String(50), nullable=True)
    status = Column(String(20), default="Active") # Active, Renewed, Terminated, Completed
    document_hash = Column(String(128), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="leases")
    property = relationship("Property", back_populates="leases")
    landlord = relationship("Landlord", back_populates="leases")
    exit_requests = relationship("LeaseExitRequest", back_populates="lease")

class LeaseExitRequest(Base):
    __tablename__ = "lease_exit_requests"
    id = Column(Integer, primary_key=True, index=True)
    lease_id = Column(String(50), ForeignKey("leases.lease_id"), nullable=False)
    tenant_id = Column(String(50), ForeignKey("tenants.tenant_id"), nullable=False)
    requested_move_out_date = Column(String(20), nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(String(20), default="Pending", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)
    lease = relationship("Lease", back_populates="exit_requests")

class PurchaseIntent(Base):
    __tablename__ = "purchase_intents"
    id = Column(Integer, primary_key=True, index=True)
    intent_id = Column(String(50), unique=True, index=True, nullable=False)
    landlord_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=True)
    property_type = Column(String(50), nullable=True)
    max_budget = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(20), default="Active", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class PurchaseTransaction(Base):
    __tablename__ = "purchase_transactions"
    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), unique=True, index=True, nullable=False)
    application_id = Column(String(50), ForeignKey("rental_applications.application_id"), unique=True, nullable=False)
    property_id = Column(String(50), ForeignKey("properties.property_id"), nullable=False)
    tenant_id = Column(String(50), ForeignKey("tenants.tenant_id"), nullable=False)
    landlord_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=False)
    sale_price = Column(Float, nullable=False)
    status = Column(String(30), default="Payment Due", nullable=False)
    payment_reference = Column(String(150), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    closed_at = Column(DateTime, nullable=True)

class Application(Base):
    __tablename__ = "rental_applications"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(String(50), unique=True, index=True, nullable=False)
    tenant_id = Column(String(50), ForeignKey("tenants.tenant_id"), nullable=False)
    property_id = Column(String(50), ForeignKey("properties.property_id"), nullable=False)
    request_type = Column(String(20), default="Rent", nullable=False)
    application_date = Column(String(20), nullable=False)
    status = Column(String(20), default="Submitted") # Submitted, Under Review, Approved, Rejected, Withdrawn
    decision_date = Column(String(20), nullable=True)
    decision_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="applications")
    property = relationship("Property", back_populates="applications")

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(String(50), unique=True, index=True, nullable=False)
    tenant_id = Column(String(50), ForeignKey("tenants.tenant_id"), nullable=True)
    landlord_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=True)
    category = Column(String(50), nullable=False) # Race, Gender, Religion, Disability, Family Status, Income/Class, Other
    description = Column(Text, nullable=False)
    status = Column(String(20), default="Open") # Open, Investigating, Resolved, Closed
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="complaints")
    landlord = relationship("Landlord", back_populates="complaints")

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String(50), unique=True, index=True, nullable=False)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), default="Lease Agreement")
    uploaded_by = Column(String(50), default="ADMIN")
    record_hash = Column(String(128), nullable=False)
    ipfs_cid = Column(String(100), nullable=True)
    storage_type = Column(String(50), default="Local development storage")
    compliance_status = Column(String(50), default="Pending Analysis") # Compliant, Flagged, Under Review
    file_path = Column(String(500), nullable=True)
    property_id = Column(String(50), nullable=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

class Broker(Base):
    __tablename__ = "brokers"
    id = Column(Integer, primary_key=True, index=True)
    broker_code = Column(String(50), unique=True, index=True, nullable=False)
    landlord_id = Column(String(50), ForeignKey("landlords.landlord_id"), nullable=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    deal_value = Column(Float, nullable=True)
    deal_duration = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ComplianceReport(Base):
    __tablename__ = "compliance_reports"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(String(50), unique=True, index=True, nullable=False)
    document_id = Column(String(50), nullable=True)
    record_id = Column(String(50), nullable=True)
    created_by = Column(String(50), nullable=True, index=True)
    input_text = Column(Text, nullable=True)
    risk_level = Column(String(20), default="LOW") # LOW, MEDIUM, HIGH, CRITICAL
    violations_json = Column(Text, nullable=True) # JSON list of violation clauses
    recommendation = Column(Text, nullable=True)
    confidence = Column(Float, default=0.95)
    model_used = Column(String(100), default="Hugging Face + Rule Fallback")
    created_at = Column(DateTime, default=datetime.utcnow)

class ComplianceJob(Base):
    __tablename__ = "compliance_jobs"

    job_id = Column(String(50), primary_key=True)
    created_by = Column(String(50), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)
    allow_external_llm = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="queued", nullable=False, index=True)
    report_id = Column(String(50), nullable=True, index=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    started_at = Column(DateTime, nullable=True)
    finished_at = Column(DateTime, nullable=True)

class RecordFile(Base):
    __tablename__ = "record_files"
    __table_args__ = (Index("ix_record_files_record", "record_type", "record_id"),)

    file_id = Column(String(50), primary_key=True)
    record_type = Column(String(20), nullable=False)
    record_id = Column(String(50), nullable=False)
    filename = Column(String(255), nullable=False)
    content = deferred(Column(LargeBinary, nullable=False))
    uploaded_by = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class BlockchainRecord(Base):
    __tablename__ = "blockchain_records"

    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(String(50), unique=True, index=True, nullable=False)
    record_type = Column(String(50), nullable=False) # LEASE, PROPERTY, DOCUMENT, APPLICATION, COMPLAINT
    record_hash = Column(String(128), nullable=False)
    block_number = Column(Integer, default=1540)
    transaction_hash = Column(String(128), nullable=False)
    actor = Column(String(50), default="ADMIN")
    previous_record_hash = Column(String(128), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(String(50), unique=True, index=True, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user_id = Column(String(50), default="SYSTEM")
    role = Column(String(20), default="ADMIN")
    action = Column(String(50), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=False)
    ip_address = Column(String(50), default="127.0.0.1")
    metadata_json = Column(Text, nullable=True)
    transaction_hash = Column(String(128), nullable=True)

class RentPayment(Base):
    __tablename__ = "rent_payments"

    id = Column(Integer, primary_key=True, index=True)
    payment_id = Column(String(50), unique=True, index=True, nullable=False)
    lease_id = Column(String(50), ForeignKey("leases.lease_id"), nullable=False)
    due_date = Column(String(20), nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String(20), default="Pending", nullable=False)
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
