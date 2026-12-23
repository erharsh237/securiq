# Backup & Restoration Test Record

- **Status:** **BLOCKED** (Direct Supabase Postgres backup/restore execution requires live Supabase dashboard/CLI project credentials not present in the local test environment).
- **Required Pre-GA Procedure:** Trigger a manual Supabase point-in-time snapshot before applying migrations `010`, `011`, and `012`, restore into a staging project, and verify row counts + RLS policies (`is_org_member`, `is_org_admin`).
