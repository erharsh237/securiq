# Database & RLS Security Audit

- **Migrations Audited:** `001` through `012_workspace_settings.sql` (`backend/supabase/migrations/`).
- **RLS Coverage:** Tenant tables (`organizations`, `organization_members`, `aws_accounts`, `scan_runs`, `findings`, `monitoring_events`, `monitoring_jobs`, `billing_profiles`, `billing_payment_methods`, `billing_invoices`, `workspace_invitations`, `workspace_monitoring_preferences`, `audit_logs`, `api_keys`, `webhooks`) have RLS enabled using `public.is_org_member(org_id)` and `public.is_org_admin(org_id)` hardened in `010_security_remediation.sql`.
- **Service-Role Usage:** Restricted to backend server routes after `requireAuth` + `req.auth.orgId` scoping.
- **Status:** **BLOCKED** for live 2-user SQL execution until migrations `010`, `011`, and `012` are applied and tested against a live Supabase project.
