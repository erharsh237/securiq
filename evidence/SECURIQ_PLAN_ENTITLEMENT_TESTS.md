# Securiq Plan Entitlement Tests (Seed vs Scale)

## 1. Centralized Entitlement Matrix (`backend/src/billing/entitlements/index.ts`)
| Entitlement | Seed (`$149/mo`) | Scale (`$399/mo`) |
| --- | --- | --- |
| `trialDays` | `7` | `7` |
| `maxAwsAccounts` | `3` | `5` |
| `manualScanning` | `true` | `true` |
| `automatedScanning` | `false` | `true` |
| `scheduledReconciliation` | `false` | `true` |
| `eventDrivenIngestion` | `false` | `true` |
| `slackAlerts` | `false` | `true` |
| `emailSecurityAlerts` | `false` | `true` |
| `inAppSecurityEvents` | `false` | `true` |
| `apiAccess` | `false` | `true` |
| `webhooksEnabled` | `false` | `true` |
| `hostedTrustCenter` | `false` | `true` |
| `githubPrAutomation` | `false` | `true` |

## 2. Server-Side Enforcement Locations
- `POST /api/aws/connect` (`awsAccounts.ts`) — enforces `PLAN_ACCOUNT_LIMITS = { seed: 3, scale: 5 }` and active access.
- `POST /api/scan` (`scan.ts` + `scanService.ts`) — blocks expired trials and blocks `triggerType === 'scheduled'` on `seed`.
- `POST /api/monitoring/reconcile` (`monitoring.ts` + `monitoringOrchestrator.ts`) — rejects `seed` with `403 PLAN_LIMIT_REACHED`.
- `POST /api/monitoring/events/ingest` (`eventIngestion.ts`) — rejects non-`scale` accounts from automated event-driven scans.
- `POST /api/report/digest/send` (`report.ts`) — rejects `seed` with `403 PLAN_LIMIT_REACHED`.
- `PATCH /api/organizations/settings` & `POST /api/organizations/slack-test` (`organizations.ts`) — Slack & Trust Center require `scale`.
- `GET/POST/DELETE /api/api-keys` (`apiKeys.ts`) — rejects `seed` and expired trials.
- `GET/POST/DELETE /api/webhooks` (`webhooks.ts`) — rejects `seed` and expired trials.
- `GET /api/v1/*` (`v1Api.ts`) — requires valid `sq_live_...` API key belonging to an active `scale` organization.

## 3. Executed Test Evidence
- `Server-side plan entitlements enforce Seed vs Scale limits (two-plan model)` — **PASS** (`0.83ms`)
- `Seed plan entitlements enforce manual-only, 3 AWS accounts, 7-day trial` — **PASS** (`1.26ms`)
- `Scale plan entitlements enforce automated monitoring, 5 AWS accounts, API & webhooks` — **PASS** (`0.19ms`)
- `Legacy free plan tier normalizes safely to seed` — **PASS** (`0.12ms`)
- `Trial lifecycle computes active, expiring_soon, expired, converted, and cancelled states` — **PASS** (`4.03ms`)
