# Attack Surface Inventory

| Component | Entry Points | Protection Mechanism |
|---|---|---|
| Marketing Site (`securiq.co`) | Static SPA (`src/`) | HTTPS, Vercel edge, no privileged keys |
| Customer Dashboard (`app.securiq.co`) | `apps/dashboard/src/App.tsx` | Deny-by-default `<RequireAuth>`, `returnTo` open-redirect guard, zero browser storage |
| Admin Console (`ops.securiq.co`) | `apps/admin-console/src/`, `api/auth/session.js` | WebAuthn passkey + `HttpOnly; Secure; SameSite=Lax` cookies + CSRF `sec-fetch-site` check |
| Backend REST API | `backend/src/app.ts` (`/api/*`) | `requireAuth`, `authorizeOrganization`, `requireOrgAdmin`, `256kb` limit, `Cache-Control: no-store`, rate limiters |
| Public API (`v1`) | `backend/src/routes/v1Api.ts` | `sq_live_` SHA-256 API keys + per-scope checks + rate limiter |
| Payment Webhooks | `backend/src/routes/billing.ts` (`/webhook`) | Razorpay HMAC-SHA256 on `rawBody` + `payment_webhook_events` deduplication |
| CloudTrail Ingestion | `backend/src/routes/monitoring.ts` (`/events/ingest`) | Timing-safe `x-securiq-event-secret` + Scale entitlement check |
