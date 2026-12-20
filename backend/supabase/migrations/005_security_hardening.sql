-- Securiq Phase 5 Migration: Security Hardening, Admin RBAC Helper & Query Performance Indexes

-- 1. Organization Admin Helper for RLS (owner / admin only)
CREATE OR REPLACE FUNCTION public.is_org_admin(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.org_id = target_org_id
      AND m.user_id = auth.uid()
      AND m.role IN ('owner', 'admin')
  );
$$;

-- 2. Composite performance indexes for high-frequency queries
CREATE INDEX IF NOT EXISTS idx_scan_runs_cooldown
  ON public.scan_runs(aws_account_id, trigger_type, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_findings_digest_resolved
  ON public.findings(aws_account_id, status, resolved_at DESC);

CREATE INDEX IF NOT EXISTS idx_website_audits_org_domain
  ON public.website_audits(org_id, domain, created_at DESC);

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS trust_directory_listed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_organizations_public_directory
  ON public.organizations(plan_tier, trust_page_enabled, trust_directory_listed)
  WHERE trust_page_enabled = TRUE AND trust_directory_listed = TRUE;
