# Security Remediation Log

- `f1c9cbd`–`1f38507`: RLS migration `010`, WebAuthn admin session hardening, centralized Seed/Scale entitlements, Razorpay HMAC + replay deduplication, SSRF guards, Upstash rate limiting, security headers, and `remediation_security.test.mjs`.
- `b6ca2ca`: Removed all `localStorage` usage from `apps/dashboard/src`, added `qa_architecture.test.mjs` and CI pipeline.
- `d26534d`: Added `returnTo` open-redirect validation, `Cache-Control: no-store` on `/api/*`, and `route_access_security.test.mjs`.
- `72265bc`, `2abf88b`, `75d6611`, `ac95810`: Non-resetting trial plan switch, Scale real-time SSE + EventBridge template, complete Plan & Billing Center (`011`), and 10-section Workspace Settings (`012`).
- Current: Added `security_attack_simulation.test.mjs`, ran 4-workspace `npm audit --omit=dev` (0 vulnerabilities), and authored `docs/security/*` (66/66 tests passing).
