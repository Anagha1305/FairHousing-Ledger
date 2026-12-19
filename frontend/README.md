# FairHousing Ledger frontend

This React 19 application uses Vite, React Router, Axios, and Tailwind CSS.

## Local development

Install dependencies and start the development server:

```powershell
npm ci
npm run dev
```

Vite serves the UI at `http://localhost:5173` and proxies `/api` requests to the FastAPI backend at `http://127.0.0.1:8000`. Start the backend first; setup instructions and environment settings are in the repository [README](../README.md).

## Available scripts

- `npm run dev` — local development server.
- `npm run build` — production bundle.
- `npm run lint` — Oxlint checks.
- `npm run preview` — serve the built bundle locally.

The UI includes role-aware navigation and route guards for usability. The backend remains responsible for authorization and record ownership.
