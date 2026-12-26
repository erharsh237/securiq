-- Securiq Migration 010: Production Security Remediation
-- Covers:
--   1. Strict RLS WITH CHECK & admin-scoped write policies (SF-01)
--   2. Restricted EXECUTE grants on SECURITY DEFINER helpers (SF-01)
--   3. Durable payment_webhook_events idempotency table (SF-06)
--   4. Durable monitoring_jobs table with retry/backoff/locking (SF-07)
--   5. API key scopes & expiration columns (SF-08)
--   6. Webhook delivery retry/replay columns (SF-11)

-- ---------------------------------------------------------------------------
-- 1. Restrict SECURITY DEFINER helper execution to authenticated & service_role
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.is_org_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_org_member(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_org_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_org_admin(UUID) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Harden RLS policies (explicit WITH CHECK + admin-only mutations)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "org_member_all_aws_accounts" ON public.aws_accounts;
DROP POLICY IF EXISTS "org_member_select_aws_accounts" ON public.aws_accounts;
CREATE POLICY "org_member_select_aws_accounts" ON public.aws_accounts
  FOR SELECT USING (public.is_org_member(org_id));
DROP POLICY IF EXISTS "org_admin_insert_aws_accounts" ON public.aws_accounts;
CREATE POLICY "org_admin_insert_aws_accounts" ON public.aws_accounts
  FOR INSERT WITH CHECK (public.is_org_admin(org_id));
DROP POLICY IF EXISTS "org_admin_update_aws_accounts" ON public.aws_accounts;
CREATE POLICY "org_admin_update_aws_accounts" ON public.aws_accounts
  FOR UPDATE USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));
DROP POLICY IF EXISTS "org_admin_delete_aws_accounts" ON public.aws_accounts;
CREATE POLICY "org_admin_delete_aws_accounts" ON public.aws_accounts
  FOR DELETE USING (public.is_org_admin(org_id));

DROP POLICY IF EXISTS api_keys_org_insert ON public.api_keys;
CREATE POLICY api_keys_org_insert ON public.api_keys
  FOR INSERT WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS api_keys_org_update ON public.api_keys;
CREATE POLICY api_keys_org_update ON public.api_keys
  FOR UPDATE USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_insert ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_insert ON public.webhook_endpoints
  FOR INSERT WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_update ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_update ON public.webhook_endpoints
  FOR UPDATE USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_delete ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_delete ON public.webhook_endpoints
  FOR DELETE USING (public.is_org_admin(org_id));

DROP POLICY IF EXISTS notifications_org_update ON public.notifications;
CREATE POLICY notifications_org_update ON public.notifications
  FOR UPDATE USING (public.is_org_member(org_id)) WITH CHECK (public.is_org_member(org_id));

DROP POLICY IF EXISTS notification_prefs_org_upsert ON public.notification_preferences;
CREATE POLICY notification_prefs_org_upsert ON public.notification_preferences
  FOR ALL USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

-- ---------------------------------------------------------------------------
-- 3. API Key scopes & expiration (SF-08)
-- ---------------------------------------------------------------------------
ALTER TABLE public.api_keys
  ADD COLUMN IF NOT EXISTS scopes JSONB NOT NULL DEFAULT '["findings:read","scans:read","accounts:read","events:read"]'::jsonb,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- ---------------------------------------------------------------------------
-- 4. Durable Razorpay webhook idempotency & reconciliation log (SF-06)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  org_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'processed',
  payload_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_org
  ON public.payment_webhook_events(org_id, processed_at DESC);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 5. Durable Monitoring Jobs table with locking, retries & DLQ (SF-07)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.monitoring_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID NOT NULL REFERENCES public.aws_accounts(id) ON DELETE CASCADE,
  job_type TEXT NOT NULL DEFAULT 'reconciliation',
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('pending', 'queued', 'running', 'completed', 'failed', 'retry_scheduled', 'canceled')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  next_run_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ,
  locked_by TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_classification TEXT,
  last_error TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_jobs_poll
  ON public.monitoring_jobs(status, next_run_at)
  WHERE status IN ('queued', 'retry_scheduled');

CREATE INDEX IF NOT EXISTS idx_monitoring_jobs_org_created
  ON public.monitoring_jobs(org_id, created_at DESC);

-- Prevent duplicate active queued/running jobs per AWS account + job_type
CREATE UNIQUE INDEX IF NOT EXISTS uq_monitoring_jobs_active_account
  ON public.monitoring_jobs(aws_account_id, job_type)
  WHERE status IN ('pending', 'queued', 'running', 'retry_scheduled');

ALTER TABLE public.monitoring_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS monitoring_jobs_org_select ON public.monitoring_jobs;
CREATE POLICY monitoring_jobs_org_select ON public.monitoring_jobs
  FOR SELECT USING (public.is_org_member(org_id));

-- ---------------------------------------------------------------------------
-- 6. Webhook delivery retry metadata (SF-11)
-- ---------------------------------------------------------------------------
ALTER TABLE public.webhook_deliveries
  ADD COLUMN IF NOT EXISTS delivery_id UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMPTZ;
