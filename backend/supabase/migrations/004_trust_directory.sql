-- Securiq Phase 4 Migration: Opt-in Public Trust Directory (trust.securiq.co)
-- Disabled by default; only Scale organizations that explicitly opt in appear in the public directory.

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS trust_directory_listed BOOLEAN NOT NULL DEFAULT FALSE;
