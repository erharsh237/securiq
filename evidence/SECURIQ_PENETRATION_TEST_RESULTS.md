# Securiq Controlled Penetration Test Results

**Scope:** Authorized automated tests executed strictly against local DEV build outputs and Express backend in-process test server (`backend/tests/pentest_regression.test.mjs` + existing 7 suites).

| Category | Test Case | Result | Evidence |
| --- | --- | --- | --- |
| Access Control | Unauthenticated requests to `/api/api-keys`, `/api/webhooks`, `/api/organizations/settings`, `/api/organizations/notifications`, `/api/v1/findings`, `/api/v1/accounts`, `/api/v1/score` with `x-org-id: ../../etc/passwd` | **PASS** (401) | `pentest_regression.test.mjs` |
| Access Control | RBAC `member` blocked by `requireOrgAdmin`; `owner`/`admin` allowed | **PASS** | `security_audit.test.mjs` |
| Secret Exposure | Regex scan of `dist/` and `apps/dashboard/dist/` for AWS keys, Razorpay secrets, Resend keys, Supabase service-role keys, webhook secrets | **PASS** (0 matches) | PowerShell scan output |
| Source Maps | Zero `.map` files in `dist/` and `apps/dashboard/dist/`; `build.sourcemap: false` set in both Vite configs | **PASS** | `pentest_regression.test.mjs` |
| Business Logic | Invalid/discontinued plans (`free`, `admin`) rejected by `getAuthoritativeBillingQuote`; Seed = `14900` cents, Scale = `39900` cents | **PASS** | `pentest_regression.test.mjs` |
| Payment Webhooks | Invalid Razorpay HMAC signature rejected | **PASS** | `pentest_regression.test.mjs` |
| XSS / Injection | Welcome email HTML escapes `<script>`, `<img>`, `"`, `'`, `<`, `>`, `&` | **PASS** | `pentest_regression.test.mjs` |
| Injection | `generateSystemUsername` strips `;`, `'`, `<`, SQL keywords | **PASS** | `pentest_regression.test.mjs` |
| SSRF | Blocks `169.254.169.254`, `127.0.0.1`, `localhost`, `10.0.0.1`, `192.168.1.1` on both outgoing webhooks and website audit | **PASS** | `pentest_regression.test.mjs` |
| DoS / Payload | Malformed JSON → `400`; >256KB body → `413`; no stack trace | **PASS** | `qa_load_readiness.test.mjs` |
| Security Headers | `X-Powered-By` removed; strict headers present | **PASS** | `security_audit.test.mjs` |

## Remaining Manual Penetration Tests
- Authenticated cross-tenant IDOR testing against a live DEV Supabase instance with two real user JWTs (Org A vs Org B).
- Live Razorpay test-mode webhook replay check against an active tunnel.
- Live AWS IAM role isolation check across two test AWS accounts.
