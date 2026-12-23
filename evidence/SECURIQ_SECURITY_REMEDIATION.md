# Securiq Security Remediation Log

## Vulnerabilities Identified & Fixed
1. **Welcome Email HTML Injection (High — Fixed):**
   - **Location:** `backend/src/services/emailService.ts`
   - **Fix:** Added `escapeHtml()` helper and escaped all interpolated values (`planName`, `to`, `username`, `tempPassword`, `dashboardUrl`, `supportEmail`, `expiryLabel`) inside `buildWelcomeEmailHtml()`.
   - **Regression Test:** `Pentest regression: welcome email HTML escapes XSS/injection payloads` in `backend/tests/pentest_regression.test.mjs`.
2. **Explicit Source Map Hardening (Medium — Fixed):**
   - **Location:** `vite.config.js`, `apps/dashboard/vite.config.ts`
   - **Fix:** Explicitly configured `build.sourcemap: false` in both Vite configs and verified zero `.map` files in both `dist/` directories.
   - **Regression Test:** `Pentest regression: production frontend dist bundles contain zero public .map source maps`.
3. **Legacy Free Fallback in EventBridge Ingestion (High — Fixed in Mission 01):**
   - **Location:** `backend/src/monitoring/eventIngestion.ts`
   - **Fix:** Rejects non-`scale` accounts from automated event-driven scans instead of falling back to `'free'`.
4. **Trial-Expiry Enforcement Gaps (High — Fixed in Mission 01):**
   - **Location:** `scan.ts`, `awsAccounts.ts`, `monitoring.ts`, `apiKeys.ts`, `webhooks.ts`
   - **Fix:** Added server-side `hasActiveAccess` / `trialStatus !== 'expired'` checks (`403 TRIAL_EXPIRED`).
5. **Account Erasure Cleanup (Medium — Fixed in Mission 01):**
   - **Location:** `backend/src/routes/account.ts`
   - **Fix:** Revokes active `api_keys` created by the deleting user and deletes their `trial_activations` row before removing the Auth user.

## Note
No software system can be declared "unhackable" or permanently free of vulnerabilities. Continue running `backend/tests/pentest_regression.test.mjs` and dependency audits in CI before every release.
