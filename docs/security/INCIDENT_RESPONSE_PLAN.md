# Security Incident Response Plan

1. **Detection:** Automated `401`/`403`/`429`/`5xx` structured JSON alerts, Razorpay webhook signature failures, or customer reports (`hello@securiq.co`).
2. **Classification:** SEV-1 (<15m: cross-tenant/credential leak), SEV-2 (<1h: auth/payment/AWS disruption), SEV-3 (<4h), SEV-4 (next business day).
3. **Containment & Revocation:** Rotate `SUPABASE_SERVICE_ROLE_KEY`, `SECURIQ_ADMIN_SESSION_SECRET`, `SECURIQ_EVENT_INGESTION_SECRET`, or affected `api_keys`; suspend compromised accounts via `platform_ban_list`.
4. **Recovery & Post-Mortem:** Verify `/health` & `/ready` 200, notify affected users per DPDP/contractual obligations, and add regression test to `backend/tests/`.
