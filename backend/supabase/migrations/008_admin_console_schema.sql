-- =============================================================================
-- 008_admin_console_schema.sql
-- Securiq Super Admin Control Center — Control Plane Schema
--
-- SAFE & IDEMPOTENT: Uses CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.
-- Does NOT drop, truncate, or modify any existing Securiq customer tables
-- created in migrations 001–007:
--   001: organizations, organization_members, aws_accounts, scan_runs,
--        compliance_rules, findings
--   002: cloud_assets, asset_relationships, monitoring_events, finding_events,
--        investigations, audit_logs
--   003: website_audits
--   006: api_keys, webhook_endpoints, webhook_deliveries, security_events,
--        notifications, notification_preferences
--   007: trial_activations
--
-- Run this in Supabase Dashboard -> SQL Editor AFTER migrations 001–007.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Platform Administrators (Owner & Super Admin RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin' CHECK (role IN ('owner', 'super_admin')),
  permissions JSONB NOT NULL DEFAULT '["*"]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  bootstrap_initial BOOLEAN NOT NULL DEFAULT false,
  notes TEXT DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT platform_admins_user_id_key UNIQUE (user_id),
  CONSTRAINT platform_admins_email_key UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_platform_admins_email_lower
  ON public.platform_admins (lower(email));
CREATE INDEX IF NOT EXISTS idx_platform_admins_active
  ON public.platform_admins (is_active);

-- -----------------------------------------------------------------------------
-- 2. Platform Admin Audit Logs (Append-only administrative trail)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email TEXT,
  admin_role TEXT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_created_at
  ON public.platform_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_target_id
  ON public.platform_audit_logs (target_id);
CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_action
  ON public.platform_audit_logs (action);

-- -----------------------------------------------------------------------------
-- 3. User Entitlement Overrides (Manual plan/limit overrides by admin)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_entitlement_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  override_plan TEXT,
  max_aws_accounts INTEGER,
  features JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_entitlement_overrides_user
  ON public.user_entitlement_overrides (user_id, is_active);

-- -----------------------------------------------------------------------------
-- 4. Feature Flags & Kill Switches (Also stores platform_ban_list metadata)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  enabled BOOLEAN NOT NULL DEFAULT false,
  rollout_percentage INTEGER NOT NULL DEFAULT 100 CHECK (rollout_percentage BETWEEN 0 AND 100),
  tier_restrictions JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed clean Securiq default flags (no Paper5 data)
INSERT INTO public.feature_flags (key, name, description, enabled, rollout_percentage, tier_restrictions)
VALUES
  ('auto_monitoring', 'Automatic Threat Monitoring', 'Continuous EventBridge-based AWS monitoring for Scale plans.', true, 100, '["scale"]'::jsonb),
  ('slack_alerts', 'Slack Security Alerts', 'Automated Slack notifications for critical/high findings.', true, 100, '["scale"]'::jsonb),
  ('public_api_keys', 'Customer API Keys', 'Allow Scale organizations to issue scoped API keys.', true, 100, '["scale"]'::jsonb),
  ('platform_ban_list', 'Platform Ban List', 'Internal blocklist managed by Securiq Super Admin.', true, 100, '[]'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. Support Tickets
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  email TEXT,
  subject TEXT NOT NULL,
  message TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status
  ON public.support_tickets (status, created_at DESC);

-- -----------------------------------------------------------------------------
-- 6. Platform Announcements & Maintenance Banners
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'maintenance', 'security', 'update')),
  target_audience TEXT NOT NULL DEFAULT 'all',
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_announcements_active
  ON public.platform_announcements (is_active, created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. Rate Limit / IP Block Log (used by api/owner.js & api/_rateLimit.js)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address TEXT,
  identifier TEXT,
  endpoint TEXT,
  action TEXT,
  reason TEXT,
  blocked BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_log_created_at
  ON public.rate_limit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limit_log_ip
  ON public.rate_limit_log (ip_address);

-- -----------------------------------------------------------------------------
-- 8. Onboarding & Lifecycle Email Delivery Logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.onboarding_email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  step_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent',
  provider_message_id TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_email_logs_user_step
  ON public.onboarding_email_logs (user_id, step_key);

CREATE TABLE IF NOT EXISTS public.lifecycle_email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  campaign_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent',
  provider_message_id TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lifecycle_email_logs_user_campaign
  ON public.lifecycle_email_logs (user_id, campaign_key);

-- -----------------------------------------------------------------------------
-- 9. Strict Row Level Security (Service-Role Backend Only)
-- -----------------------------------------------------------------------------
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlement_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lifecycle_email_logs ENABLE ROW LEVEL SECURITY;

-- Note: With RLS enabled and NO permissive policies for anon/authenticated roles,
-- these admin control-plane tables are strictly inaccessible from browser clients
-- and can ONLY be accessed by the backend / api/owner.js using SUPABASE_SERVICE_ROLE_KEY.

-- =============================================================================
-- BOOTSTRAP YOUR FIRST SECURIQ SUPER ADMIN OWNER
-- 1. First, sign up normally in Securiq Dashboard (http://localhost:5173)
--    with your owner email (e.g. you@securiq.co) and confirm your email.
-- 2. Then run the INSERT below (replace with your real email):
--
-- INSERT INTO public.platform_admins (user_id, email, role, permissions, is_active, bootstrap_initial, notes)
-- SELECT id, email, 'owner', '["*"]'::jsonb, true, true, 'Initial Securiq Super Admin'
-- FROM auth.users
-- WHERE lower(email) = lower('you@securiq.co')
-- ON CONFLICT (email) DO UPDATE
--   SET role = 'owner', is_active = true, updated_at = now();
-- =============================================================================
