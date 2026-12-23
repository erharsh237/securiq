# Security Monitoring Audit

- **Structured Logging:** `backend/src/app.ts` logs JSON entries (`ts`, `reqId`, `method`, `path`, `status`, `durationMs`) for `5xx`, `401`, `403`, and `429` responses with `X-Request-Id` correlation and zero secret/token logging.
- **Scale Real-Time Monitoring:** `backend/src/monitoring/eventIngestion.ts` + `realtimeBus.ts` + `GET /api/monitoring/stream` stream CloudTrail EventBridge events to Scale workspaces only.
- **Remaining Gap:** External centralized APM/SIEM forwarding (e.g., Sentry/Grafana) is not yet configured.
