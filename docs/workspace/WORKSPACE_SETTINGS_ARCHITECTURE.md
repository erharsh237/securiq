# Securiq Workspace Settings Architecture

- **Frontend (`apps/dashboard/src/pages/SettingsPage.tsx`):** 10-section organization settings console (General, Members & Roles, Security & Access, AWS Account Management, Notifications, Integrations, Monitoring Preferences, Audit Logs, Data & Retention, Danger Zone) using React state and authenticated `/api/workspace/*` & `/api/organizations/*` APIs with zero browser storage.
- **Backend (`backend/src/routes/workspaceSettings.ts`):** Mounted at `/api/workspace`, backed by `requireAuth`, `requireOrgAdmin`, and `isOwnerOnlyAuthorized` checks.
- **Database (`backend/supabase/migrations/012_workspace_settings.sql`):** Extends `organizations` (`country`, `timezone`, `logo_data_url`, `mfa_required`, `session_timeout_minutes`) and adds `workspace_invitations` + `workspace_monitoring_preferences` with strict `is_org_member` / `is_org_admin` RLS.
