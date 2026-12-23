# Authentication Security Audit

- **Customer Dashboard (`apps/dashboard`):** Deny-by-default `<RequireAuth>` wraps all non-public routes; redirects unauthenticated users to `/login?returnTo=...` with open-redirect validation in `Login.tsx`.
- **Admin Console (`api/auth/session.js`):** WebAuthn passkeys + `HttpOnly; Secure; SameSite=Lax` session cookies + `sec-fetch-site` CSRF check + rate limiting (`checkRateLimit` / `checkDistributedRateLimit`).
- **Backend API:** `requireAuth` validates Supabase Bearer JWTs on every protected route; `/api/*` sets `Cache-Control: no-store, no-cache, must-revalidate, private`.
- **Verification:** `route_access_security.test.mjs` verified `401` and `Cache-Control: no-store` across all protected endpoints.
