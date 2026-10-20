import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.merkle.tree import MerkleTree, sha256_hash
from app.nlp.analyzer import analyze_housing_text

client = TestClient(app)

def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

def test_login():
    res = client.post("/api/auth/login", json={"username": "admin", "password": "admin123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["user"]["role"] == "ADMIN"

def test_get_dashboard_metrics():
    res = client.get("/api/analytics/dashboard")
    assert res.status_code == 200
    data = res.json()
    assert data["totalProperties"] >= 5
    assert data["registeredTenants"] >= 5
    assert data["activeLeases"] >= 3

def test_properties_crud():
    # 1. Login
    login_res = client.post("/api/auth/login", json={"username": "admin", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create
    import uuid
    prop_id = f"TEST_PROP_{uuid.uuid4().hex[:6].upper()}"
    create_res = client.post("/api/properties", json={
        "property_id": prop_id,
        "address": "999 Innovation Way",
        "city": "Austin",
        "state": "TX",
        "country": "USA",
        "property_type": "Loft",
        "bedrooms": 2,
        "bathrooms": 2.0,
        "owner_id": "LAND001",
        "status": "Active"
    }, headers=headers)
    assert create_res.status_code == 201

    # 3. Read
    get_res = client.get(f"/api/properties/{prop_id}")
    assert get_res.status_code == 200
    assert get_res.json()["city"] == "Austin"

    # 4. Soft Delete
    del_res = client.delete(f"/api/properties/{prop_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "Inactive"

def test_nlp_compliance_clause():
    text = "Families with children not allowed."
    res = client.post("/api/compliance/analyze", json={"text": text})
    assert res.status_code == 200
    data = res.json()
    assert data["risk_level"] == "HIGH"
    assert len(data["violations"]) > 0
    assert data["violations"][0]["type"] == "FAMILY_STATUS_DISCRIMINATION"

def test_merkle_tree_proof_and_verification():
    leaves = ["TX1", "TX2", "TX3", "TX4"]
    tree = MerkleTree(leaves)
    root = tree.get_root()
    leaf0 = tree.leaf_hashes[0]
    proof = tree.generate_proof(leaf0)
    assert MerkleTree.verify_proof(leaf0, proof, root) is True
    # Tamper test
    tampered_leaf = leaf0[:-4] + "ffff"
    assert MerkleTree.verify_proof(tampered_leaf, proof, root) is False

def test_blockchain_explorer():
    res = client.get("/api/blockchain/records")
    assert res.status_code == 200
    records = res.json()
    assert len(records) >= 4
    first = records[0]
    assert "transaction_hash" in first
    assert "record_hash" in first

def test_sdg_impact():
    res = client.get("/api/sdg/impact")
    assert res.status_code == 200
    data = res.json()
    assert len(data["goals"]) == 6
