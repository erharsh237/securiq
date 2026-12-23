# Securiq Incident Response Plan

## 1. Severity Classification
| Severity | Definition | Initial Response SLA |
|---|---|---|
| **SEV-1 (Critical)** | Suspected cross-tenant data exposure, leaked AWS/DB secret, auth bypass, or production outage | Immediate (< 15 min) |
| **SEV-2 (High)** | Payment webhook failures, AWS STS scan failure across orgs, elevated 5xx rate | < 1 hour |
| **SEV-3 (Medium)** | Single-org integration failure, non-critical UI regression, email delivery delay | < 4 hours |
| **SEV-4 (Low)** | Minor cosmetic or documentation defect | Next business day |

## 2. Containment & Eradication
1. **Cross-Tenant / Auth Incident:** Rotate `SUPABASE_SERVICE_ROLE_KEY`, `SECURIQ_ADMIN_SESSION_SECRET`, and `SECURIQ_EVENT_INGESTION_SECRET`; invalidate active sessions; inspect structured JSON logs via `X-Request-Id`.
2. **AWS Credential / Role Incident:** Revoke or rotate Securiq IAM principal credentials; notify affected customers to update/detach their cross-account IAM Role ARN.
3. **Abuse / DDoS:** Tighten Upstash Redis rate limits (`apiLimiter` / `expensiveOpLimiter`) and Cloudflare/edge WAF rules.

## 3. Recovery & Post-Mortem
- Verify `GET /health` and `GET /ready` return HTTP 200.
- Document root cause, blast radius, and regression test added in `docs/production/REMEDIATION_LOG.md`.
