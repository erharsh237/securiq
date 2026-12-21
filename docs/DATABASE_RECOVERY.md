# Securiq Database Backup & Recovery Guide

## Architecture
- **Primary DB:** Supabase PostgreSQL (`dltpfzcayfwnaqygvlah.supabase.co`)
- **Secondary DB:** Neon Serverless PostgreSQL (synced every **12 hours** via GitHub Actions)
- **Additional Copy:** GitHub Actions artifact (`securiq-db-backup-<run_id>`, retained 14 days)

> **Why scheduled sync instead of live dual-write?**
> An accidental `DELETE`/`DROP` on the primary would wipe a live replica instantly. A 12-hour snapshot lets you recover cleanly without affecting API latency.

---

## One-Time Setup

### 1. Get your two Postgres connection strings
- **Supabase (`PRIMARY_DATABASE_URL`):**
  Supabase Dashboard → **Project Settings → Database → Connection string** → copy the **Session pooler** or **Direct connection** URI (includes password, port `5432`).
- **Neon (`SECONDARY_DATABASE_URL`):**
  Neon Console → your project → **Connect** → copy the Postgres connection URI (`postgresql://...neon.tech/neondb?sslmode=require`).

### 2. Add GitHub Repository Secrets (never commit them to Git)
Go to **GitHub → `erharsh237/securiq` → Settings → Secrets and variables → Actions → New repository secret**:
1. `PRIMARY_DATABASE_URL` = your Supabase URI
2. `SECONDARY_DATABASE_URL` = your Neon URI

### 3. Test it once
Go to **GitHub → Actions → Database Backup Sync (Supabase -> Neon) → Run workflow**.

---

## How to Recover If Primary Data Is Lost
1. **Option A — Restore from Neon to Supabase:**
   ```powershell
   $env:SECONDARY_DATABASE_URL = "postgresql://...neon.tech/..."
   $env:PRIMARY_DATABASE_URL   = "postgresql://...supabase.co/..."
   pg_dump $env:SECONDARY_DATABASE_URL --schema=public --format=custom --no-owner --no-acl --clean --if-exists --file=recover.dump
   pg_restore --dbname=$env:PRIMARY_DATABASE_URL --no-owner --no-acl --clean --if-exists recover.dump
   ```
2. **Option B — Restore from a GitHub Actions backup artifact:**
   Download `securiq-db-backup-<run_id>` from **Actions**, extract `securiq_public_backup.dump`, and run:
   ```powershell
   pg_restore --dbname=$env:PRIMARY_DATABASE_URL --no-owner --no-acl --clean --if-exists securiq_public_backup.dump
   ```
3. **Important:** `auth.users` lives in Supabase's `auth` schema, not `public`. For full auth recovery, enable Supabase Pro backups or dump `--schema=auth` separately into a restricted encrypted store.

---

## Paperclip / Securiq AI Studio Backups
Paperclip's embedded PostgreSQL saves local dumps to:
`C:\Users\erhar\.paperclip\instances\default\data\backups\`
Copy both that folder and `C:\Users\erhar\.paperclip\instances\default\secrets\` to off-machine cloud storage regularly.
