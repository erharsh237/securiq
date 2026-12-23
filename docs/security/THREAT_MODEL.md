# STRIDE Threat Model

| Threat | Category | Mitigation Implemented | Verification |
|---|---|---|---|
| Forged `x-org-id` or URL `/u/:id` spoofing | Spoofing / EoP | `<RequireAuth>` locks URL to `user.id`; backend verifies `organization_members` row for `req.auth.orgId` | **VERIFIED SECURE FOR TESTED SCOPE** |
| Seed customer invoking Scale APIs | Elevation of Privilege | `authorizeFeature` / `backend/src/billing/entitlements/index.ts` blocks Seed & expired trials (`403`) | **VERIFIED SECURE FOR TESTED SCOPE** |
| SSRF to cloud metadata (`169.254.169.254`) | Tampering / Info Disclosure | DNS & IP range SSRF validator in `webhooks.ts` and `websiteAudit.ts` | **VERIFIED SECURE FOR TESTED SCOPE** |
| Razorpay webhook forgery or replay | Tampering / Repudiation | HMAC-SHA256 `rawBody` verification + `payment_webhook_events` deduplication | **VERIFIED SECURE FOR TESTED SCOPE** |
| XSS / token theft from `localStorage` | Information Disclosure | Zero `localStorage`/`sessionStorage` in `apps/dashboard/src`; `HttpOnly` cookies in `api/auth/session.js` | **VERIFIED SECURE FOR TESTED SCOPE** |
