# Trust Boundary Analysis

1. **Browser <-> Express Backend:** Untrusted client; every request passes through CORS allowlist, `securityHeaders`, `256kb` JSON parser, rate limiters, and `requireAuth` (Supabase JWT + `organization_members` lookup).
2. **Admin Browser <-> Vercel `/api/auth/session`:** Protected by WebAuthn verification, `HttpOnly`/`Secure`/`SameSite=Lax` cookies, and `sec-fetch-site: cross-site` CSRF rejection.
3. **Backend <-> Supabase Postgres:** Uses `SUPABASE_SERVICE_ROLE_KEY` strictly server-side after authenticating caller and scoping queries by `req.auth.orgId`; direct client queries governed by RLS (`010`, `011`, `012`).
4. **Backend <-> Customer AWS Accounts:** Cross-account `STS AssumeRole` with server-generated UUIDv4 `ExternalId` and `sts:GetCallerIdentity` verification (`backend/src/config/awsClient.ts`).
5. **Backend <-> External URLs (Webhooks & Website Audit):** Guarded against SSRF (loopback, RFC1918, `169.254.169.254`, CGNAT, ULA, IPv4-mapped IPv6, unsafe redirects).
