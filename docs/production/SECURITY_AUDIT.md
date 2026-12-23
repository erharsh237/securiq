# Securiq Security Audit

**Audit Standard:** OWASP Top 10 & OWASP ASVS Baseline
**Date:** 2026-12-23

## 1. Verified Security Controls
| Control Area | Implementation | Verification |
|---|---|---|
| Tenant Isolation & RLS | `backend/supabase/migrations/010_security_remediation.sql`, `authorizeOrganization`, `requireOrgAdmin` | Unit & Express `401`/RBAC tests pass; live 2-user DB RLS test pending live Supabase credentials. |
| Authentication & Admin Sessions | Supabase JWT (`Authorization: Bearer`) + Admin WebAuthn passkey + HttpOnly signed session cookie (`api/auth/session.js`) | Verified in `api/auth/session.js` and route auth tests. |
| Server-Side Entitlements | `backend/src/billing/entitlements/index.ts` enforces Seed/Scale/Trial server-side | Verified by `remediation_security.test.mjs`. |
| SSRF Protection | Blocks localhost, `169.254.169.254`, RFC1918, CGNAT, ULA, IPv4-mapped IPv6, credentialed URLs, and unsafe redirects (`webhooks.ts`, `websiteAudit.ts`) | Verified by unit & pentest regression tests. |
| XSS & Injection Defense | Welcome email HTML escapes XSS payloads; system username strips script/SQL chars; parameterized Supabase SDK queries | Verified by `pentest_security.test.mjs`. |
| Payload & Rate Limits | `256kb` JSON body limit (`413`), malformed JSON handler (`400`), `apiLimiter` (120/min) & `expensiveOpLimiter` (12/min) via Upstash Redis/fallback (`429`) | Verified by `edge_load_regression.test.mjs` & `remediation_security.test.mjs`. |
| HTTP Security Headers | `HSTS`, `CSP`, `Permissions-Policy`, `X-Request-Id`, `X-Powered-By` disabled | Verified by HTTP response assertions. |
| Dependency Security | `npm --prefix backend audit --omit=dev` | **0 vulnerabilities**. |

## 2. Residual Risks & External Dependencies
- Live 2-user cross-tenant SQL RLS verification on production Supabase instance.
- Live AWS `STS AssumeRole` ExternalId verification against a real AWS IAM role.
- Live Razorpay webhook signature verification with live webhook secret.
