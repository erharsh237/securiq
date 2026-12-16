-- Securiq Phase 2 Migration: Autonomous Cloud Infrastructure Security Engineer
-- Additive schema preserving all v1.0 tables and data.

-- 1. Extend aws_accounts with honest monitoring health & freshness fields
ALTER TABLE public.aws_accounts
  ADD COLUMN IF NOT EXISTS monitoring_mode TEXT NOT NULL DEFAULT 'reconciliation_only'
    CHECK (monitoring_mode IN ('event_driven_and_reconciliation', 'reconciliation_only', 'paused')),
  ADD COLUMN IF NOT EXISTS monitoring_status TEXT NOT NULL DEFAULT 'reconciliation_only'
    CHECK (monitoring_status IN ('active', 'degraded', 'reconciliation_only', 'paused', 'connection_error')),
  ADD COLUMN IF NOT EXISTS last_event_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_reconciliation_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error TEXT,
  ADD COLUMN IF NOT EXISTS event_bus_configured BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Extend findings with lifecycle state, risk score, confidence, and regression tracking
ALTER TABLE public.findings
  ADD COLUMN IF NOT EXISTS rule_version TEXT NOT NULL DEFAULT '1.0.0',
  ADD COLUMN IF NOT EXISTS lifecycle_state TEXT NOT NULL DEFAULT 'DETECTED'
    CHECK (lifecycle_state IN (
      'DETECTED', 'INVESTIGATING', 'ACTION_REQUIRED', 'REMEDIATION_AVAILABLE',
      'REMEDIATION_IN_PROGRESS', 'VERIFYING', 'RESOLVED', 'STILL_OPEN',
      'VERIFICATION_FAILED', 'ACCEPTED_RISK', 'SUPPRESSED', 'REGRESSED'
    )),
  ADD COLUMN IF NOT EXISTS risk_score INTEGER NOT NULL DEFAULT 50 CHECK (risk_score >= 0 AND risk_score <= 100),
  ADD COLUMN IF NOT EXISTS confidence TEXT NOT NULL DEFAULT 'HIGH' CHECK (confidence IN ('HIGH', 'MEDIUM', 'LOW')),
  ADD COLUMN IF NOT EXISTS last_observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS regression_count INTEGER NOT NULL DEFAULT 0;

-- 3. Normalized Cloud Resource Inventory
CREATE TABLE IF NOT EXISTS public.cloud_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID NOT NULL REFERENCES public.aws_accounts(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'aws' CHECK (provider IN ('aws', 'azure', 'gcp')),
  region TEXT NOT NULL DEFAULT 'global',
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  resource_name TEXT,
  exposure_status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (exposure_status IN ('public', 'internal', 'restricted', 'unknown')),
  config_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deleted')),
  first_discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (aws_account_id, resource_type, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_cloud_assets_org_type ON public.cloud_assets(org_id, resource_type);
CREATE INDEX IF NOT EXISTS idx_cloud_assets_account_status ON public.cloud_assets(aws_account_id, status);

-- 4. Resource Relationships (Attack-Path & Context Graph)
CREATE TABLE IF NOT EXISTS public.asset_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID NOT NULL REFERENCES public.aws_accounts(id) ON DELETE CASCADE,
  source_asset_id UUID NOT NULL REFERENCES public.cloud_assets(id) ON DELETE CASCADE,
  target_asset_id UUID NOT NULL REFERENCES public.cloud_assets(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'VERIFIED' CHECK (confidence IN ('VERIFIED', 'POTENTIAL')),
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_asset_id, target_asset_id, relationship_type)
);

CREATE INDEX IF NOT EXISTS idx_asset_rel_org ON public.asset_relationships(org_id);

-- 5. Continuous Monitoring Events (EventBridge Idempotency & Audit)
CREATE TABLE IF NOT EXISTS public.monitoring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID NOT NULL REFERENCES public.aws_accounts(id) ON DELETE CASCADE,
  provider_event_id TEXT NOT NULL,
  event_source TEXT NOT NULL,
  event_name TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'global',
  affected_resource_arn TEXT,
  actor_identity TEXT,
  plain_english_summary TEXT,
  processing_status TEXT NOT NULL DEFAULT 'processed'
    CHECK (processing_status IN ('received', 'processed', 'ignored', 'failed')),
  error_message TEXT,
  event_time TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (aws_account_id, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_monitoring_events_account_time ON public.monitoring_events(aws_account_id, received_at DESC);

-- 6. Finding Lifecycle & Audit History
CREATE TABLE IF NOT EXISTS public.finding_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  previous_state TEXT,
  new_state TEXT,
  actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('system', 'user', 'event_ingestion', 'reconciliation')),
  actor_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_finding_events_finding ON public.finding_events(finding_id, created_at DESC);

-- 7. Security Investigations (Contextual & Attack-Path Summaries)
CREATE TABLE IF NOT EXISTS public.investigations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID NOT NULL REFERENCES public.aws_accounts(id) ON DELETE CASCADE,
  primary_finding_id UUID REFERENCES public.findings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  risk_classification TEXT NOT NULL DEFAULT 'CONTEXTUAL'
    CHECK (risk_classification IN ('VERIFIED_EXPOSURE', 'CONTEXTUAL', 'POTENTIAL_PATH')),
  related_asset_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_finding_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_investigations_org ON public.investigations(org_id, updated_at DESC);

-- 8. Organization Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_user_id UUID,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org_time ON public.audit_logs(org_id, created_at DESC);

-- Enable RLS on all new tenant tables
ALTER TABLE public.cloud_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finding_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_member_select_cloud_assets" ON public.cloud_assets
  FOR SELECT USING (public.is_org_member(org_id));

CREATE POLICY "org_member_select_asset_relationships" ON public.asset_relationships
  FOR SELECT USING (public.is_org_member(org_id));

CREATE POLICY "org_member_select_monitoring_events" ON public.monitoring_events
  FOR SELECT USING (public.is_org_member(org_id));

CREATE POLICY "org_member_select_finding_events" ON public.finding_events
  FOR SELECT USING (public.is_org_member(org_id));

CREATE POLICY "org_member_select_investigations" ON public.investigations
  FOR SELECT USING (public.is_org_member(org_id));

CREATE POLICY "org_member_select_audit_logs" ON public.audit_logs
  FOR SELECT USING (public.is_org_member(org_id));
