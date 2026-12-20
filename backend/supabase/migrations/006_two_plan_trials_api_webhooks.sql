-- Migration 006: Two-plan model (Seed & Scale) with 7-day trials, API keys, webhooks, security events, and notifications

-- 1. Add trial & subscription lifecycle columns to organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS trial_status TEXT NOT NULL DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'trialing';

-- Normalize any legacy 'free' plan rows to 'seed' with expired trial so existing data stays valid without granting free access
UPDATE public.organizations
SET
  plan_tier = 'seed',
  trial_status = CASE WHEN trial_status = 'not_started' THEN 'expired' ELSE trial_status END,
  subscription_status = CASE WHEN subscription_status = 'trialing' AND trial_ends_at IS NULL THEN 'expired' ELSE subscription_status END
WHERE plan_tier = 'free';

-- Ensure plan_tier check constraint only permits 'seed' and 'scale'
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_plan_tier_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations DROP CONSTRAINT organizations_plan_tier_check;
  END IF;
END $$;

ALTER TABLE public.organizations
  ALTER COLUMN plan_tier SET DEFAULT 'seed';

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_plan_tier_check CHECK (plan_tier IN ('seed', 'scale'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_trial_status_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_trial_status_check
      CHECK (trial_status IN ('not_started', 'active', 'expiring_soon', 'expired', 'converted', 'cancelled'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_subscription_status_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_subscription_status_check
      CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'cancelled', 'expired'));
  END IF;
END $$;

-- 2. API Keys (Scale only, SHA-256 hashed, raw key shown once)
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  created_by UUID,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_org_id ON public.api_keys (org_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON public.api_keys (key_hash) WHERE revoked_at IS NULL;

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS api_keys_org_select ON public.api_keys;
CREATE POLICY api_keys_org_select ON public.api_keys
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS api_keys_org_insert ON public.api_keys;
CREATE POLICY api_keys_org_insert ON public.api_keys
  FOR INSERT WITH CHECK (public.is_org_member(org_id));

DROP POLICY IF EXISTS api_keys_org_update ON public.api_keys;
CREATE POLICY api_keys_org_update ON public.api_keys
  FOR UPDATE USING (public.is_org_member(org_id));

-- 3. Outgoing Webhook Endpoints (Scale only)
CREATE TABLE IF NOT EXISTS public.webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  secret_hash TEXT NOT NULL,
  events JSONB NOT NULL DEFAULT '["finding.created","finding.resolved","scan.completed"]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_org_id ON public.webhook_endpoints (org_id);

ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_endpoints_org_select ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_select ON public.webhook_endpoints
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_insert ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_insert ON public.webhook_endpoints
  FOR INSERT WITH CHECK (public.is_org_member(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_update ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_update ON public.webhook_endpoints
  FOR UPDATE USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS webhook_endpoints_org_delete ON public.webhook_endpoints;
CREATE POLICY webhook_endpoints_org_delete ON public.webhook_endpoints
  FOR DELETE USING (public.is_org_member(org_id));

-- 4. Webhook Delivery Logs (Scale only)
CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  webhook_id UUID NOT NULL REFERENCES public.webhook_endpoints(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  status_code INTEGER,
  success BOOLEAN NOT NULL DEFAULT FALSE,
  attempt INTEGER NOT NULL DEFAULT 1,
  response_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_org_created ON public.webhook_deliveries (org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook_id ON public.webhook_deliveries (webhook_id);

ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_deliveries_org_select ON public.webhook_deliveries;
CREATE POLICY webhook_deliveries_org_select ON public.webhook_deliveries
  FOR SELECT USING (public.is_org_member(org_id));

-- 5. Security Events (Scale automated event stream & API feed)
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  aws_account_id UUID REFERENCES public.aws_accounts(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'INFO',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_events_org_created ON public.security_events (org_id, created_at DESC);

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS security_events_org_select ON public.security_events;
CREATE POLICY security_events_org_select ON public.security_events
  FOR SELECT USING (public.is_org_member(org_id));

-- 6. Notifications (In-app, email, slack delivery history)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'in_app',
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  delivery_status TEXT NOT NULL DEFAULT 'delivered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_org_created ON public.notifications (org_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notifications_org_select ON public.notifications;
CREATE POLICY notifications_org_select ON public.notifications
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS notifications_org_update ON public.notifications;
CREATE POLICY notifications_org_update ON public.notifications
  FOR UPDATE USING (public.is_org_member(org_id));

-- 7. Notification Preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  org_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  slack_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  critical_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  high_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  resolved_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  regression_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  scan_failed_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notification_prefs_org_select ON public.notification_preferences;
CREATE POLICY notification_prefs_org_select ON public.notification_preferences
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS notification_prefs_org_upsert ON public.notification_preferences;
CREATE POLICY notification_prefs_org_upsert ON public.notification_preferences
  FOR ALL USING (public.is_org_member(org_id)) WITH CHECK (public.is_org_member(org_id));
