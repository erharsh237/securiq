# Securiq Threat Detection Verification & Proof

## 1. Pipeline Modules Inspected
- **Collectors (`backend/src/collectors/`):** `iamCollector.ts`, `s3Collector.ts`, `ec2Collector.ts`, `rdsCollector.ts`, `cloudtrailCollector.ts`.
- **Scanners (`backend/src/scanners/`):** `iamScanner.ts`, `s3Scanner.ts`, `sgScanner.ts`, `encryptionScanner.ts`, `loggingScanner.ts`.
- **Orchestration & Events:**
  - `backend/src/services/scanService.ts` (`runFullEvaluationForCredentials`, `executeAccountScan`).
  - `backend/src/providers/aws/awsAdapter.ts` (`normalizeEvent`).
  - `backend/src/monitoring/eventIngestion.ts` (`verifyEventIngestionSecret`, `ingestCloudEvent`).
  - `backend/src/monitoring/monitoringOrchestrator.ts` (`deriveHonestMonitoringStatus`, `runAccountReconciliation`, `startMonitoringOrchestrator`).
  - `backend/src/services/scoring.ts` (`calculateSecuriqScore`).
  - `backend/src/services/webhooks.ts` (`emitSecurityEventAndWebhooks`, `signWebhookPayload`).

## 2. Detection Modes Clearly Separated
| Mode | Plans | Actual Mechanism |
| --- | --- | --- |
| Manual scan | Seed & Scale | `POST /api/scan` → live STS `AssumeRole` evaluation across enabled regions |
| Scheduled reconciliation | Scale only | `startMonitoringOrchestrator()` loop polling connected `scale` accounts stale > 24h |
| Event-driven detection | Scale only | `POST /api/monitoring/events/ingest` protected by `x-securiq-event-secret` (timing-safe compare), deduplicated via `UNIQUE(aws_account_id, provider_event_id)` |
| Honest status reporting | All | `deriveHonestMonitoringStatus()` distinguishes `active`, `reconciliation_only`, `degraded`, `paused`, and `connection_error` |

## 3. Verified Automated Test Evidence (41/41 PASS)
- `AwsProviderAdapter normalizes EventBridge CloudTrail payload and rejects malformed events` — **PASS** (`4.22ms`)
- `Who Changed What extracts IAM principal and plain-English summary from CloudTrail EventBridge event` — **PASS** (`0.42ms`)
- `Finding lifecycle state machine and risk scoring handle regressions and Verify Fix accurately` — **PASS** (`0.22ms`)
- `Event ingestion secret verification rejects empty or mismatched secrets` — **PASS** (`0.92ms`)
- `All 10 Seed Top 10 AWS checks evaluate FAIL and PASS states accurately` — **PASS** (`3.35ms`)
- `STS AssumeRole validates inputs, handles mocked success/failure, and reads enabled regions` — **PASS** (`1.28ms`)
- `CloudFormation template enforces ExternalId, read-only policies, and rejects write actions` — **PASS** (`2.83ms`)
- `Securiq Score calculation, bucketing, and read-only remediation snippets work cleanly` — **PASS** (`0.74ms`)
- `Webhook payload HMAC-SHA256 signing is deterministic` — **PASS** (`0.73ms`)

## 4. Honest Limitation Statement
No live AWS account credentials are present inside the execution sandbox. Therefore, **deterministic unit/integration tests and Express endpoint checks were executed against mocked/fixture AWS payloads**, while live misconfiguration testing on a real AWS sandbox account (introducing/fixing S3 public access, SG `0.0.0.0/0`, IAM MFA) remains pending DEV AWS role credentials.
