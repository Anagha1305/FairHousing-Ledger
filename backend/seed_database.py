import os
import sys
import logging
from datetime import datetime

# Add app to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal, Base
from app.config import settings
from app.models import (
    User, Landlord, Tenant, Property, Lease, Application,
    Complaint, Document, BlockchainRecord, AuditLog, ComplianceReport
)
from app.auth.jwt import hash_password
from app.blockchain.client import calculate_record_hash

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fairhousing.seed")

def seed():
    if settings.APP_ENV.lower() == "production":
        raise RuntimeError("Demo seed data must never be loaded into a production environment")
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Seed System Users for Role-Based Access Demo
        demo_users = [
            {"username": "admin", "email": "admin@fairhousing.org", "full_name": "Chief Governance Auditor", "role": "ADMIN", "pass": "admin123"},
            {"username": "manager", "email": "manager@fairhousing.org", "full_name": "Housing Records Officer", "role": "MANAGER", "pass": "manager123"},
            {"username": "landlord", "email": "michael@realtycorp.com", "full_name": "Michael Realty Owner", "role": "LANDLORD", "pass": "landlord123"},
            {"username": "tenant", "email": "sarah.khan@example.com", "full_name": "Sarah Khan", "role": "TENANT", "pass": "tenant123"},
            {"username": "auditor", "email": "auditor@independent.org", "full_name": "Fair Housing Compliance Auditor", "role": "AUDITOR", "pass": "auditor123"},
        ]

        for u in demo_users:
            if not db.query(User).filter(User.username == u["username"]).first():
                user_obj = User(
                    username=u["username"],
                    email=u["email"],
                    full_name=u["full_name"],
                    role=u["role"],
                    hashed_password=hash_password(u["pass"]),
                    is_active=True
                )
                db.add(user_obj)
        db.commit()
        logger.info(f"Users seeded (admin, manager, landlord, tenant, auditor).")

        # 2. Seed Landlords from Datasets.txt
        landlords_data = [
            {"id": "LAND001", "name": "Michael Realty", "contact": "michael@realtycorp.com", "rating": 4.8, "props": 3},
            {"id": "LAND002", "name": "Prime Estates", "contact": "contact@primeestates.com", "rating": 4.4, "props": 2},
            {"id": "LAND003", "name": "Horizon Properties", "contact": "info@horizonprops.com", "rating": 3.9, "props": 4},
        ]
        for l in landlords_data:
            if not db.query(Landlord).filter(Landlord.landlord_id == l["id"]).first():
                land_obj = Landlord(
                    landlord_id=l["id"],
                    name=l["name"],
                    contact=l["contact"],
                    rating=l["rating"],
                    total_properties=l["props"],
                    status="Active"
                )
                db.add(land_obj)
        db.commit()
        logger.info(f"Landlords seeded.")

        # 3. Seed Tenants from Datasets.txt
        tenants_data = [
            {"id": "TEN001", "name": "Sarah Khan", "dob": "1992-05-14", "email": "sarah.khan@example.com", "phone": "+1-555-0101", "occ": "Software Engineer", "income": 60000.0},
            {"id": "TEN002", "name": "John Smith", "dob": "1988-11-22", "email": "john.smith@example.com", "phone": "+1-555-0102", "occ": "Graphic Designer", "income": 55000.0},
            {"id": "TEN003", "name": "Maria Garcia", "dob": "1995-02-18", "email": "maria.garcia@example.com", "phone": "+1-555-0103", "occ": "Healthcare Worker", "income": 48000.0},
            {"id": "TEN004", "name": "David Chen", "dob": "1990-08-30", "email": "david.chen@example.com", "phone": "+1-555-0104", "occ": "Accountant", "income": 72000.0},
            {"id": "TEN005", "name": "Aisha Patel", "dob": "1996-04-12", "email": "aisha.patel@example.com", "phone": "+1-555-0105", "occ": "Teacher", "income": 52000.0},
        ]
        for t in tenants_data:
            if not db.query(Tenant).filter(Tenant.tenant_id == t["id"]).first():
                ten_obj = Tenant(
                    tenant_id=t["id"],
                    name=t["name"],
                    date_of_birth=t["dob"],
                    email=t["email"],
                    phone=t["phone"],
                    occupation=t["occ"],
                    annual_income=t["income"],
                    status="Active"
                )
                db.add(ten_obj)
        db.commit()
        logger.info(f"Tenants seeded.")

        # 4. Seed Properties from Datasets.txt
        properties_data = [
            {"id": "PROP001", "address": "101 Green Street", "city": "New York", "state": "NY", "type": "Apartment", "beds": 2, "baths": 1.0, "owner": "LAND001", "status": "Rented"},
            {"id": "PROP002", "address": "25 Lake View", "city": "Chicago", "state": "IL", "type": "Condo", "beds": 3, "baths": 2.0, "owner": "LAND002", "status": "Rented"},
            {"id": "PROP003", "address": "742 Evergreen Terrace", "city": "Springfield", "state": "OR", "type": "Single Family", "beds": 4, "baths": 3.0, "owner": "LAND001", "status": "Active"},
            {"id": "PROP004", "address": "12 Maple Avenue", "city": "Boston", "state": "MA", "type": "Studio", "beds": 1, "baths": 1.0, "owner": "LAND002", "status": "Active"},
            {"id": "PROP005", "address": "88 Sunset Boulevard", "city": "Los Angeles", "state": "CA", "type": "Penthouse", "beds": 3, "baths": 2.5, "owner": "LAND001", "status": "Rented"},
        ]
        for p in properties_data:
            if not db.query(Property).filter(Property.property_id == p["id"]).first():
                prop_obj = Property(
                    property_id=p["id"],
                    address=p["address"],
                    city=p["city"],
                    state=p["state"],
                    country="USA",
                    property_type=p["type"],
                    bedrooms=p["beds"],
                    bathrooms=p["baths"],
                    owner_id=p["owner"],
                    status=p["status"]
                )
                db.add(prop_obj)
        db.commit()
        logger.info(f"Properties seeded.")

        # 5. Seed Leases & Blockchain Records from Datasets.txt
        leases_data = [
            {"id": "LEASE001", "tenant": "TEN001", "prop": "PROP001", "land": "LAND001", "start": "2026-01-01", "end": "2026-12-31", "rent": 1200.0, "dep": 1200.0, "status": "Active"},
            {"id": "LEASE002", "tenant": "TEN002", "prop": "PROP002", "land": "LAND002", "start": "2026-02-01", "end": "2027-01-31", "rent": 1500.0, "dep": 1500.0, "status": "Active"},
            {"id": "LEASE003", "tenant": "TEN003", "prop": "PROP004", "land": "LAND002", "start": "2025-06-01", "end": "2026-05-31", "rent": 950.0, "dep": 950.0, "status": "Completed"},
            {"id": "LEASE004", "tenant": "TEN004", "prop": "PROP005", "land": "LAND001", "start": "2026-03-01", "end": "2027-02-28", "rent": 2200.0, "dep": 2200.0, "status": "Active"},
        ]

        prev_hash = "GENESIS_BLOCK_00000000000000000000000000000000000000000000000000000000"
        block_num = 1540

        for l in leases_data:
            lease_dict = {
                "lease_id": l["id"], "tenant_id": l["tenant"], "property_id": l["prop"],
                "landlord_id": l["land"], "rent": l["rent"], "start_date": l["start"], "end_date": l["end"]
            }
            record_h = calculate_record_hash(lease_dict)

            if not db.query(Lease).filter(Lease.lease_id == l["id"]).first():
                lease_obj = Lease(
                    lease_id=l["id"],
                    tenant_id=l["tenant"],
                    property_id=l["prop"],
                    landlord_id=l["land"],
                    start_date=l["start"],
                    end_date=l["end"],
                    monthly_rent=l["rent"],
                    deposit=l["dep"],
                    status=l["status"],
                    document_hash=record_h
                )
                db.add(lease_obj)

            # Blockchain Record
            if not db.query(BlockchainRecord).filter(BlockchainRecord.record_id == l["id"]).first():
                tx_hash = f"0x{record_h[:32]}{l['id'].lower()}{block_num}"
                bc_obj = BlockchainRecord(
                    record_id=l["id"],
                    record_type="LEASE",
                    record_hash=record_h,
                    block_number=block_num,
                    transaction_hash=tx_hash,
                    actor="ADMIN",
                    previous_record_hash=prev_hash,
                    timestamp=datetime.utcnow()
                )
                db.add(bc_obj)
                prev_hash = record_h
                block_num += 1

                # Audit Log
                audit_obj = AuditLog(
                    audit_id=f"AUD-INIT-{l['id']}",
                    timestamp=datetime.utcnow(),
                    user_id="ADMIN",
                    role="ADMIN",
                    action="CREATE_LEASE",
                    entity_type="LEASE",
                    entity_id=l["id"],
                    ip_address="127.0.0.1",
                    metadata_json=f'{{"rent": {l["rent"]}, "property": "{l["prop"]}"}}',
                    transaction_hash=tx_hash
                )
                db.add(audit_obj)
        db.commit()
        logger.info(f"Leases and blockchain records committed.")

        # 6. Seed Rental Applications from Datasets.txt
        apps_data = [
            {"id": "APP001", "ten": "TEN001", "prop": "PROP001", "date": "2025-12-10", "status": "Approved", "dec_date": "2025-12-15", "reason": "Meets credit and income requirements"},
            {"id": "APP002", "ten": "TEN002", "prop": "PROP002", "date": "2026-01-05", "status": "Approved", "dec_date": "2026-01-10", "reason": "Satisfactory background check"},
            {"id": "APP003", "ten": "TEN005", "prop": "PROP001", "date": "2026-02-15", "status": "Rejected", "dec_date": "2026-02-18", "reason": "Income threshold not met"},
            {"id": "APP004", "ten": "TEN003", "prop": "PROP003", "date": "2026-03-01", "status": "Under Review", "dec_date": None, "reason": None},
            {"id": "APP005", "ten": "TEN002", "prop": "PROP005", "date": "2026-03-12", "status": "Submitted", "dec_date": None, "reason": None},
        ]
        for a in apps_data:
            if not db.query(Application).filter(Application.application_id == a["id"]).first():
                app_obj = Application(
                    application_id=a["id"],
                    tenant_id=a["ten"],
                    property_id=a["prop"],
                    application_date=a["date"],
                    status=a["status"],
                    decision_date=a["dec_date"],
                    decision_reason=a["reason"]
                )
                db.add(app_obj)
        db.commit()
        logger.info(f"Rental applications seeded.")

        # 7. Seed Housing Discrimination Complaints from Datasets.txt
        complaints_data = [
            {"id": "COMP001", "ten": "TEN001", "land": "LAND001", "cat": "Religion", "desc": "Inquiry about religious holiday observance during lease signing", "status": "Investigating"},
            {"id": "COMP002", "ten": "TEN002", "land": "LAND002", "cat": "Disability", "desc": "Refusal to accommodate registered assistance service animal", "status": "Open"},
            {"id": "COMP003", "ten": "TEN005", "land": "LAND001", "cat": "Family Status", "desc": "Landlord stated verbally that units are not suitable for young children", "status": "Open"},
            {"id": "COMP004", "ten": "TEN003", "land": "LAND003", "cat": "Gender", "desc": "Differential deposit terms requested during negotiation", "status": "Resolved"},
        ]
        for c in complaints_data:
            if not db.query(Complaint).filter(Complaint.complaint_id == c["id"]).first():
                comp_obj = Complaint(
                    complaint_id=c["id"],
                    tenant_id=c["ten"],
                    landlord_id=c["land"],
                    category=c["cat"],
                    description=c["desc"],
                    status=c["status"]
                )
                db.add(comp_obj)
        db.commit()
        logger.info(f"Complaints seeded.")

        # 8. Seed Verified Documents & Compliance Reports
        docs_data = [
            {"id": "DOC001", "name": "Standard_Lease_Agreement_PROP001.pdf", "type": "Lease Agreement", "status": "Compliant"},
            {"id": "DOC002", "name": "Rental_Addendum_Rules_PROP002.pdf", "type": "Rental Addendum", "status": "Flagged - Needs Review"},
        ]
        for d in docs_data:
            if not db.query(Document).filter(Document.document_id == d["id"]).first():
                doc_hash = calculate_record_hash({"id": d["id"], "name": d["name"]})
                doc_obj = Document(
                    document_id=d["id"],
                    filename=d["name"],
                    file_type=d["type"],
                    uploaded_by="ADMIN",
                    record_hash=doc_hash,
                    ipfs_cid=f"QmLocal{doc_hash[:40]}",
                    storage_type="Local development storage",
                    compliance_status=d["status"]
                )
                db.add(doc_obj)
        db.commit()
        logger.info(f"Documents seeded.")

        # 9. Seed Compliance Reports
        if not db.query(ComplianceReport).first():
            reports = [
                {
                    "id": "REP001",
                    "text": "Families with children not allowed in upper floor units.",
                    "risk": "HIGH",
                    "viols": str([{"type": "FAMILY_STATUS_DISCRIMINATION", "text": "Families with children not allowed", "explanation": "Restricting families with children violates Fair Housing Act.", "confidence": 0.96}]),
                    "rec": "Remove restrictions against families with children.",
                    "conf": 0.96
                },
                {
                    "id": "REP002",
                    "text": "Landlord may evict tenant without notice.",
                    "risk": "CRITICAL",
                    "viols": str([{"type": "ILLEGAL_EVICTION_CLAUSE", "text": "evict tenant without notice", "explanation": "Statutory law guarantees procedural due process.", "confidence": 0.98}]),
                    "rec": "Revise eviction terms to comply with statutory court proceedings.",
                    "conf": 0.98
                }
            ]
            for r in reports:
                rep_obj = ComplianceReport(
                    report_id=r["id"],
                    input_text=r["text"],
                    risk_level=r["risk"],
                    violations_json=r["viols"],
                    recommendation=r["rec"],
                    confidence=r["conf"],
                    model_used="Hugging Face + Rule Fallback"
                )
                db.add(rep_obj)
            db.commit()
            logger.info("Compliance reports seeded.")

        logger.info("DATABASE SEEDING COMPLETED SUCCESSFULLY! All records idempotent.")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
