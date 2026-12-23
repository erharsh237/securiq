-- 012_workspace_settings.sql
-- Workspace Settings: general profile fields, invitations, security policies, and monitoring preferences

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS logo_data_url text,
  ADD COLUMN IF NOT EXISTS mfa_required boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS session_timeout_minutes integer NOT NULL DEFAULT 480;

CREATE TABLE IF NOT EXISTS public.workspace_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member',
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  invited_by uuid,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_workspace_invitations_org_status
  ON public.workspace_invitations(org_id, status);

CREATE TABLE IF NOT EXISTS public.workspace_monitoring_preferences (
  org_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  default_regions jsonb NOT NULL DEFAULT '["us-east-1"]'::jsonb,
  enabled_categories jsonb NOT NULL DEFAULT '["iam","s3","ec2","rds","logging"]'::jsonb,
  min_severity text NOT NULL DEFAULT 'low',
  suppressed_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_monitoring_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspace_invitations_select ON public.workspace_invitations;
CREATE POLICY workspace_invitations_select ON public.workspace_invitations
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS workspace_invitations_admin_write ON public.workspace_invitations;
CREATE POLICY workspace_invitations_admin_write ON public.workspace_invitations
  FOR ALL USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));

DROP POLICY IF EXISTS workspace_monitoring_prefs_select ON public.workspace_monitoring_preferences;
CREATE POLICY workspace_monitoring_prefs_select ON public.workspace_monitoring_preferences
  FOR SELECT USING (public.is_org_member(org_id));

DROP POLICY IF EXISTS workspace_monitoring_prefs_admin_write ON public.workspace_monitoring_preferences;
CREATE POLICY workspace_monitoring_prefs_admin_write ON public.workspace_monitoring_preferences
  FOR ALL USING (public.is_org_admin(org_id)) WITH CHECK (public.is_org_admin(org_id));
