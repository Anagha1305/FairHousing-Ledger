import os
import logging
import requests
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.config import settings
from app.database import engine
from app.routers import (
    auth, properties, tenants, landlords, leases,
    applications, complaints, compliance, documents,
    blockchain, merkle, audit, analytics, sdg, payments, brokers, purchase_intents, purchase_transactions, record_files
)

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("fairhousing.main")

# Refuse unsafe deployment configuration before serving requests.
settings.validate_security_settings()

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Decentralized tamper-proof rental history ledger ensuring transparent housing transactions."
)

@app.on_event("startup")
def verify_database_connection():
    # Schema changes are applied explicitly with `alembic upgrade head`.
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    logger.info("Database connection verified.")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(properties.router, prefix=settings.API_V1_STR)
app.include_router(tenants.router, prefix=settings.API_V1_STR)
app.include_router(landlords.router, prefix=settings.API_V1_STR)
app.include_router(leases.router, prefix=settings.API_V1_STR)
app.include_router(applications.router, prefix=settings.API_V1_STR)
app.include_router(complaints.router, prefix=settings.API_V1_STR)
app.include_router(compliance.router, prefix=settings.API_V1_STR)
app.include_router(documents.router, prefix=settings.API_V1_STR)
app.include_router(record_files.router, prefix=settings.API_V1_STR)
app.include_router(blockchain.router, prefix=settings.API_V1_STR)
app.include_router(merkle.router, prefix=settings.API_V1_STR)
app.include_router(audit.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(sdg.router, prefix=settings.API_V1_STR)
app.include_router(payments.router, prefix=settings.API_V1_STR)
app.include_router(brokers.router, prefix=settings.API_V1_STR)
app.include_router(purchase_intents.router, prefix=settings.API_V1_STR)
app.include_router(purchase_transactions.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "tagline": "Transparent Housing. Verifiable Records. Fairer Decisions.",
        "status": "Online",
        "version": settings.VERSION,
        "docs": "/docs",
        "apiPrefix": settings.API_V1_STR
    }

@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        database_status = "connected"
    except Exception:
        logger.exception("Health check could not reach the database")
        return JSONResponse(status_code=503, content={"status": "unhealthy", "database": "unavailable"})
    blockchain_status = "not_configured"
    if settings.BLOCKCHAIN_RPC_URL and settings.CONTRACT_ADDRESS:
        try:
            response = requests.post(settings.BLOCKCHAIN_RPC_URL,
                                     json={"jsonrpc": "2.0", "method": "eth_chainId", "params": [], "id": 1},
                                     timeout=1.5)
            blockchain_status = "connected" if response.ok and response.json().get("result") else "unavailable"
        except Exception:
            blockchain_status = "unavailable"
    storage_status = "public_ipfs_enabled" if settings.ALLOW_PUBLIC_IPFS_UPLOADS else "local_storage"
    overall = "healthy" if blockchain_status in {"connected", "not_configured"} else "degraded"
    return {"status": overall, "database": database_status, "blockchain": blockchain_status, "document_storage": storage_status}

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again or contact support."}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
