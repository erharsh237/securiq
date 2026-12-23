# Admin Console Security Audit

- **Authentication & Sessions:** `api/auth/session.js` issues `HttpOnly; Secure; SameSite=Lax` cookies, verifies WebAuthn passkeys via `@simplewebauthn/server`, checks platform bans (`checkPlatformBan`), enforces `sec-fetch-site: cross-site` CSRF rejection, and applies rate limiting (`checkRateLimit` / `checkDistributedRateLimit`).
- **Privilege Separation:** Customer workspace roles (`owner`, `admin`, `member`) cannot access platform admin endpoints.
- **Dependency Audit:** `npm --prefix apps/admin-console audit --omit=dev` = **0 vulnerabilities**.
