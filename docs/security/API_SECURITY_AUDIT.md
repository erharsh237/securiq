# API Security Audit

- **Payload & Parser Hardening:** `express.json({ limit: '256kb' })` (`413` on oversize, `400` on malformed JSON, zero stack traces).
- **Headers & CORS:** `X-Powered-By` disabled; `HSTS`, `CSP`, `Permissions-Policy`, `X-Request-Id`, and `Cache-Control: no-store` enforced; strict CORS origin allowlist (`backend/src/app.ts` & `api/_cors.js`).
- **Rate Limiting:** `apiLimiter` (120/min) and `expensiveOpLimiter` (12/min) verified to return `429 RATE_LIMIT_EXCEEDED`.
- **Verification:** All protected API endpoints tested in `route_access_security.test.mjs` and `security_attack_simulation.test.mjs` (`66/66` suite pass).
