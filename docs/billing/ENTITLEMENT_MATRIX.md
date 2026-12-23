# Securiq Entitlement Matrix (`backend/src/billing/entitlements/index.ts`)

| Capability | Seed (₹12,499/mo) | Scale (₹32,999/mo) | Expired / Cancelled / Past Due |
|---|---|---|---|
| Trial Duration | 7 days | 7 days | Blocked (`403`) |
| Max AWS Accounts | 3 | 5 | 0 new connections (`403`) |
| Manual Security Scans | Included (Unlimited) | Included (Unlimited) | Blocked (`403`) |
| Automated Monitoring & Reconciliation | Blocked (`403`) | Included | Blocked (`403`) |
| Real-Time EventBridge Stream (`/api/monitoring/stream`) | Blocked (`403`) | Included | Blocked (`403`) |
| Slack / Email Security Alerts | Blocked (`403`) | Included | Blocked (`403`) |
| REST API Keys (`/api/v1`) & Webhooks | Blocked (`403`) | Included | Blocked (`403`) |
| Evidence History Retention | 90 days | 365 days | Read-only historical view |
