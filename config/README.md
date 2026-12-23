# Repository Config Note

Standard Node.js, Vite, TypeScript, and Vercel configuration JSON files (`package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vercel.json`, `.oxlintrc.json`, `.reticle.json`) must remain at the repository root so CLI tools, bundlers, and deployment platforms auto-discover them.

## Organized Folders
- `evidence/` — Engineering reports, verification matrices, pentest results, security/privacy/legal docs (`SECURIQ_*.md`).
- `docs/` — Product documentation and `docs/archive/` for legacy text exports.
- `scripts/utilities/` — One-off maintenance and asset processing scripts.
- `apps/dashboard/` — Securiq SaaS Dashboard (`app.securiq.co`).
- `backend/` — Express + TypeScript API (`backend/src`, `backend/supabase/migrations`, `backend/tests`).
- `src/` — Securiq marketing website (`securiq.co`).
