# Infrastructure Security Audit

- **Hosting & TLS:** Marketing (`securiq.co`), Customer App (`app.securiq.co`), and Admin Console (`ops.securiq.co`) hosted on Vercel (HTTPS); Backend API hosted on Render (`backend/`).
- **CI/CD Gates (`.github/workflows/ci.yml`):** Enforces `npm run lint:dashboard`, `npm run typecheck`, `npm run build:all`, `npm test` (66/66), and `npm --prefix backend audit --omit=dev` (0 vulnerabilities) on every push/PR to `main`.
- **Operability:** `GET /health`, `GET /ready`, and `SIGTERM`/`SIGINT` graceful shutdown verified in `backend/src/app.ts`.
