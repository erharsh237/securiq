# Securiq Deployment Runbook

## 1. Deployment Topology
- **Marketing (`securiq.co`):** Vercel (`npm run build:marketing`).
- **Customer Dashboard (`app.securiq.co`):** Vercel (`apps/dashboard`, `npm run build:dashboard`).
- **Admin Console (`ops.securiq.co`):** Vercel (`apps/admin-console`, `npm run build:admin` + `api/auth/session.js`).
- **Backend API:** Render (`backend/`, `npm run build:backend` -> `node dist/app.js`).

## 2. Pre-Deployment Gate (Automated in `.github/workflows/ci.yml`)
1. `npm run lint:dashboard` (0 errors)
2. `npm run typecheck` (`npx tsc -p backend/tsconfig.json --noEmit`)
3. `npm run build:all`
4. `npm test` (`node --test backend/tests/*.mjs`, 56/56 passing)
5. `npm --prefix backend audit --omit=dev` (0 vulnerabilities)

## 3. Database Migrations
1. Back up Supabase Postgres before applying schema changes.
2. Apply migrations in `backend/supabase/migrations/` (including `010_security_remediation.sql`).
3. Verify RLS policies with a 2-user cross-tenant check.

## 4. Health Verification & Rollback
- Verify `GET https://<backend-host>/health` -> `{"ok":true}` and `GET https://<backend-host>/ready` -> `{"ok":true,"ready":true}`.
- Backend handles `SIGTERM` and `SIGINT` gracefully via `server.close()` before exit.
- **Rollback:** Revert the commit on `main` or promote the previous deployment in Vercel / Render, and apply the down/rollback SQL if a migration was involved.
