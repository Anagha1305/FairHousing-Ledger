# FairHousing Ledger

FairHousing Ledger is a housing workflow prototype with role-based workspaces, rental listings and applications, leases, payment tracking, complaint records, preliminary agreement screening, audit history, and document hash verification.

Agreement screening is decision support only. It combines deterministic rules with optional Gemini analysis and a jurisdiction-filtered knowledge base. It does not determine legal compliance or replace qualified legal review. The knowledge base intentionally contains no unverified legal material.

## Project layout

- `frontend/` — React 19 and Vite application.
- `backend/` — FastAPI API, SQLAlchemy models, document processing, audit, and compliance services.
- `backend/migrations/` — Alembic schema migrations.
- `blockchain/` — Solidity ledger and local development scripts.
- `docs/`, `data/` — project documentation and data assets.

## Local setup

Use Python 3.10 or newer and Node.js 20 or newer.

1. Create the backend environment and install dependencies:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

2. Edit `backend/.env`. Keep SQLite for a simple local run. Replace `JWT_SECRET` with a random value. Leave the Gemini and blockchain keys blank unless you have configured those services. External Gemini processing is user opt-in; public IPFS uploads are disabled by default.

3. Apply the database schema and optionally load the demo dataset:

   ```powershell
   alembic upgrade head
   python seed_database.py
   ```

   `seed_database.py` is for local development and refuses to run with `APP_ENV=production`.

4. Start the API from the `backend` directory:

   ```powershell
   uvicorn app.main:app --reload
   ```

5. In another terminal, start the frontend:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

   Vite proxies `/api` requests to `http://127.0.0.1:8000`. The API docs are available at `http://127.0.0.1:8000/docs`.

## Printing and shared papers

Applications and leases have a **Files** button where the tenant and landlord can share PDF, DOCX or TXT papers. The print and download icons create a copy of the current record. The download is HTML and the print dialog can save it as a PDF. Payment rows also offer record copies. Shared papers download in their original format.

The prototype stores shared papers in the database, subject to `MAX_UPLOAD_SIZE_BYTES`. For a larger deployment, move file contents to persistent object storage and plan retention and backups. Previously uploaded document records can download their original file when it still exists in local development storage. Metadata-only compliance uploads have no original file to download.

Apply `alembic upgrade head` after updating the backend to create the shared file table.

## Configuration

The backend reads `backend/.env`. Important settings:

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite by default; PostgreSQL is supported. |
| `JWT_SECRET` | Signs access tokens. Use a random secret of at least 32 characters in production. |
| `APP_ENV` | Use `production` to enable production secret checks and block demo seeding. |
| `CORS_ORIGINS` | Comma-separated list of allowed browser origins. |
| `MAX_UPLOAD_SIZE_BYTES` | Upload size limit (10 MiB by default). |
| `GEMINI_API_KEY` | Optional Gemini API key. Sending agreement content externally requires user opt-in in the UI. |
| `COMPLIANCE_JURISDICTION` | Jurisdiction label used for screening and knowledge-base filtering. |
| `LEGAL_KNOWLEDGE_BASE` | Optional path to verified legal source entries. |
| `ALLOW_PUBLIC_IPFS_UPLOADS` | Defaults to `false`; public pinning can expose uploaded documents. |
| `BLOCKCHAIN_RPC_URL`, `CONTRACT_ADDRESS`, `BLOCKCHAIN_PRIVATE_KEY` | Optional blockchain connection. Never use a development key in production. |

Do not commit `.env`, production keys, uploaded agreements, or a populated local database. Hashes and blockchain references can still be linkable metadata; do not put personal information in on-chain fields.

## Current boundaries

- Agreement uploads are recorded as jobs and analyzed by FastAPI in-process background tasks; the UI polls for progress. These jobs are not durable across process restarts. Production workloads need a persistent queue (such as Redis with a worker), retry policy, and monitoring.
- Verified legal provisions must be reviewed for source, effective date, and jurisdiction before they are added to the knowledge base.
- Payment tracking records status; it does not process or verify a real payment.
- Local blockchain and local storage modes are development conveniences, not production infrastructure.
- Role and record access is enforced by the API; frontend route checks are only a usability layer.

## Useful commands

```powershell
# Backend checks
cd backend
python -m pytest

# Frontend build and lint
cd ..\frontend
npm run build
npm run lint

# Blockchain checks
cd ..\blockchain
npm test
```
