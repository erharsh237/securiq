-- Migration 007: DEV Trial Activations, Email Delivery Tracking & Onboarding Progress

-- 1. Trial activations ledger (server-authoritative 7-day trial provisioning & email status)
CREATE TABLE IF NOT EXISTS public.trial_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  org_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  plan_tier TEXT NOT NULL CHECK (plan_tier IN ('seed', 'scale')),
  source TEXT NOT NULL DEFAULT 'hero' CHECK (source IN ('hero', 'pricing', 'admin')),
  trial_started_at TIMESTAMPTZ NOT NULL,
  trial_ends_at TIMESTAMPTZ NOT NULL,
  trial_status TEXT NOT NULL DEFAULT 'active'
    CHECK (trial_status IN ('active', 'expiring_soon', 'expired', 'converted', 'cancelled')),
  temp_password_hash TEXT,
  temp_password_expires_at TIMESTAMPTZ,
  temp_password_consumed_at TIMESTAMPTZ,
  email_delivery_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (email_delivery_status IN ('pending', 'sent', 'failed', 'pending_config')),
  email_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_trial_activations_email_lower
  ON public.trial_activations (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_trial_activations_user_id
  ON public.trial_activations (user_id);

ALTER TABLE public.trial_activations ENABLE ROW LEVEL SECURITY;

-- Service role only by default; authenticated users can read only their own activation row
DROP POLICY IF EXISTS trial_activations_self_select ON public.trial_activations;
CREATE POLICY trial_activations_self_select ON public.trial_activations
  FOR SELECT USING (auth.uid() = user_id);

-- 2. Onboarding & company profile metadata on organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS company_website TEXT,
  ADD COLUMN IF NOT EXISTS industry TEXT,
  ADD COLUMN IF NOT EXISTS company_size TEXT,
  ADD COLUMN IF NOT EXISTS onboarding_step INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
