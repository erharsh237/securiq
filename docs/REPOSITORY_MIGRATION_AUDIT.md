# Repository Migration Audit

**Date:** 2026-12-15  
**Destination Repository:** `e:\securiq\securiq` (`https://github.com/erharsh237/securiq.git`, branch `main`, pre-merge HEAD `355d1973ca41f092a510ee3dd2ff8cd885577951`)  
**Source Repository:** `e:\securiq\securiq-app` (`https://github.com/erharsh237/securiq-app.git`, branch `feat/v1-mvp-cspm`, pre-merge HEAD `8016353a05c911e161c13aaa91d31b4c239ccfaf`)  
**Recoverable Backup:** `e:\securiq-backup\` (`securiq` and `securiq-app` snapshots prior to consolidation)

## What Was Consolidated
- **Marketing Website** (`securiq.co`): Retained at repository root (`src/`, `public/`, `index.html`, `vercel.json`) to preserve existing deployment root and build paths.
- **SaaS Dashboard** (`app.securiq.co`): Migrated from `securiq-app/frontend` to `apps/dashboard/` (including uncommitted signup tab and onboarding improvements).
- **Backend API**: Migrated from `securiq-app/backend` to `backend/` (Express + TypeScript + AWS SDK v3 + Supabase PostgreSQL + Razorpay routes + `backend/supabase/` migrations).
- **Documentation**: Merged `securiq-app/docs/` into `docs/`.
- **Security & Secrets**: Real `.env` files were preserved locally and excluded via `.gitignore`.
