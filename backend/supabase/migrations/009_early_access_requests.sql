-- =============================================================================
-- 009_early_access_requests.sql
-- Securiq Early Access Form Submissions -> Admin Console (Operations)
--
-- SAFE & IDEMPOTENT: Uses CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.
-- Run this in Supabase Dashboard -> SQL Editor.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.early_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  company_size TEXT NOT NULL,
  requested_plan TEXT NOT NULL DEFAULT 'seed',
  tools_used TEXT NOT NULL,
  headache TEXT DEFAULT '',
  consent BOOLEAN NOT NULL DEFAULT true,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'invited', 'archived')),
  admin_notes TEXT DEFAULT '',
  source TEXT NOT NULL DEFAULT 'marketing_site',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_early_access_requests_created_at
  ON public.early_access_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_early_access_requests_status
  ON public.early_access_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_early_access_requests_email_lower
  ON public.early_access_requests (lower(email));

-- Strict RLS: Service-role backend only (browser clients cannot read customer leads)
ALTER TABLE public.early_access_requests ENABLE ROW LEVEL SECURITY;
