# Securiq Architecture Audit

**Date:** 2026-12-15  
**Scope:** Consolidated `securiq` repository (`apps/dashboard`, `backend`, `backend/supabase/migrations`)

## 1. Existing Architecture & Functional Modules
- **Frontend (`apps/dashboard`):** React 19 + Vite 8 + TypeScript + Supabase Auth (`AuthContext.tsx`). Pages: `Login.tsx`, `OnboardingPage.tsx`, `ConnectPage.tsx`, `Dashboard.tsx`, `ReportPage.tsx`. Components: `FindingsTable.tsx`, `FixDrawer.tsx`, `FixButton.tsx`, `ScanButton.tsx`, `SeverityBadge.tsx`.
- **Backend (`backend`):** Express 5 + TypeScript + AWS SDK v3 (`sts`, `iam`, `s3`, `s3-control`, `ec2`, `rds`, `cloudtrail`).
  - `config/awsClient.ts` — Read-only STS `AssumeRole` (`ExternalId`, 900s in-memory session) + enabled regions discovery.
  - `collectors/*` — IAM, S3, EC2, RDS, CloudTrail collectors.
  - `scanners/*` — Deterministic Seed Top 10 evaluators (`IAM-01..03`, `S3-01..02`, `EC2-01..02`, `RDS-01..02`, `LOG-01`).
  - `remediation/*` — Resource-specific Terraform HCL & AWS CLI snippet generators.
  - `services/billing.ts` — Authoritative INR/USD pricing quotes & Razorpay HMAC verification.
  - `routes/*` — `organizations`, `awsAccounts`, `scan`, `findings`, `fix`, `report`, `billing`.
- **Database (`backend/supabase/migrations/001_initial_schema.sql`):** `organizations`, `organization_members`, `aws_accounts`, `scan_runs`, `compliance_rules`, `findings` with `is_org_member()` RLS.

## 2. Gaps & Technical Debt Identified
1. **No Multi-Cloud Provider Abstraction:** Collectors and scanners are coupled directly to AWS functions without a `CloudProviderAdapter` interface.
2. **Manual/Scheduled Scan-Only Model:** No EventBridge event ingestion pipeline, idempotency store, persistent reconciliation tracking, or honest monitoring health/freshness status.
3. **No Normalized Asset Inventory or Relationship Graph:** Collectors gather transient data during a scan but do not persist `cloud_assets` or `asset_relationships`.
4. **Simplified Finding Lifecycle:** `findings.status` only tracks `FAIL | PASS | SUPPRESSED` without `lifecycle_state`, `regression_count`, `risk_score`, or `finding_events` history.
5. **No Contextual Investigation or AI Intelligence Abstraction:** No relationship-based risk analysis or provider-independent AI explanation layer grounded in deterministic findings.
6. **Dashboard Experience:** Currently 3 nav links (`Connect AWS`, `Dashboard`, `Trust Report`); needs a full security operations workspace (`Overview`, `Assets`, `Findings`, `Monitoring`, `Compliance`, `Activity`, `Reports`, `Settings/Billing`) in the existing `Dashboard.css` dark theme.

## 3. Implementation Sequence
1. **Phase 1 (Foundation):** Multi-cloud `CloudProviderAdapter`, centralized entitlements, audit logger, and additive PostgreSQL schema `002_autonomous_engineer_schema.sql`.
2. **Phase 2 (Inventory & Monitoring):** Normalized AWS asset discovery, `EventBridge` event ingestion + idempotency + targeted evaluation, periodic reconciliation orchestrator, and honest monitoring health status.
3. **Phase 3 (Detection, Lifecycle & Intelligence):** Versioned rule registry, finding lifecycle state machine + regression tracking, resource relationship graph & contextual investigations, and grounded AI intelligence service.
4. **Phase 4 (Remediation, Compliance & Dashboard):** Multi-framework compliance views, Activity timeline, Assets/Findings/Monitoring views in `apps/dashboard`, and full automated test + build verification.
