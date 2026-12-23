# Securiq Privacy Implementation Summary

## Implemented Technical Controls
- **Unchecked Consent by Default:** Verified `agreedTerms` in `apps/dashboard/src/Login.tsx` initializes to `false`. No optional marketing/analytics checkboxes are preselected.
- **Data Minimization:** `trial_activations` stores only email, normalized username, plan, source, UTC trial dates, SHA-256 hash of temp password (never plaintext), and email delivery status.
- **No Static AWS Keys:** Customers connect read-only via cross-account IAM roles (`SecurityAudit` + `ViewOnlyAccess`) with server-generated `ExternalId` and temporary STS credentials in memory only.
- **Data Portability & Right to Erasure (`backend/src/routes/account.ts`):**
  - `GET /api/account/export` exports user profile and organization memberships.
  - `DELETE /api/account` requires matching confirmation email + literal phrase `DELETE MY ACCOUNT`, revokes API keys, deletes `trial_activations`, deletes sole-owner organizations (cascading all customer records), preserves shared orgs safely, and logs anonymized `account.member_erased`.
- **Policy Route Aliases:** `/terms`, `/privacy`, `/legal/terms-of-service`, `/legal/privacy-policy` configured in `src/config/routes.js`.

## Legal Review Reminder
Technical controls support India's DPDP Act 2023 and general privacy-by-design principles, **but do not constitute legal certification**. Have qualified legal counsel review policy text, grievance officer details, cross-border transfer disclosures (AWS / Supabase / Resend / Razorpay), and retention schedules before public launch.
