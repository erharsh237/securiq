# Securiq — Autonomous Cloud Infrastructure Security

Securiq is an autonomous cloud infrastructure security engineer for AWS—monitoring cloud configurations, detecting misconfigurations, generating resource-specific Terraform HCL and AWS CLI fixes, and verifying remediation.

## Repository Structure
- **Marketing Website (`securiq.co`):** Root (`src/`, `public/`, `index.html`)
- **SaaS Dashboard (`app.securiq.co`):** `apps/dashboard/`
- **Backend API:** `backend/` (Express + TypeScript + AWS SDK v3 + Supabase PostgreSQL)
- **Database Migrations:** `backend/supabase/`
- **Documentation:** `docs/`

## Prerequisites
- Node.js 20+ and npm
- Supabase project (PostgreSQL + Auth)

## Quick Start
1. Install dependencies:
   ```bash
   npm install
   npm --prefix apps/dashboard install
   npm --prefix backend install
   ```
2. Configure `.env` files using `.env.example` as reference.
3. Run locally:
   ```bash
   npm run dev:marketing   # Marketing site
   npm run dev:dashboard   # SaaS dashboard
   npm run dev:backend     # Backend API (port 6002)
   ```
4. Build all targets:
   ```bash
   npm run build:all
   ```

See `docs/UNIFIED_ARCHITECTURE.md`, `docs/UNIFIED_DEPLOYMENT_GUIDE.md`, and `docs/ENVIRONMENT_VARIABLES.md` for full details.
