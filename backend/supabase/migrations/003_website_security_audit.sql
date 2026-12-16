-- Securiq Phase 3 Migration: 1-Click Website Security Audit & Malware/Magecart Skimmer Detection
-- Runs side-by-side on all plans; malware_findings are locked server-side on Free and unlocked instantly upon upgrade.

CREATE TABLE IF NOT EXISTS public.website_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL,
  domain TEXT NOT NULL,
  detected_platform TEXT NOT NULL DEFAULT 'Custom / Other',
  audit_score INTEGER NOT NULL CHECK (audit_score >= 0 AND audit_score <= 100),
  audit_findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  malware_findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  malware_findings_count INTEGER NOT NULL DEFAULT 0,
  scripts_analyzed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_website_audits_org_time ON public.website_audits(org_id, created_at DESC);

ALTER TABLE public.website_audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_member_select_website_audits" ON public.website_audits
  FOR SELECT USING (public.is_org_member(org_id));
