# Securiq Marketing Claims Matrix

Maps every marketing claim on `securiq.co` to actual implementation status in `securiq-app` (`backend/` + `frontend/`).

| Claim / Capability | Status | Notes & Accurate Copy Rule |
|---|---|---|
| Read-only AWS IAM via 1-click CloudFormation (`SecurityAudit` + `ViewOnlyAccess`, `ExternalId`, 900s STS) | **Implemented & Verified** | Implemented in `securiq-app` onboarding + STS AssumeRole flow. Zero static keys stored. |
| Seed Top 10 deterministic AWS checks (IAM-01..03, S3-01..02, EC2-01..02, RDS-01..02, LOG-01) | **Implemented & Verified** | Deterministic checks across enabled AWS regions. |
| 0–100 Securiq Security Score & severity grouping (Critical Blockers, Compliance Gaps, Passing) | **Implemented & Verified** | Indicator of AWS posture; never claim formal audit certification. |
| Resource-specific Terraform HCL & AWS CLI remediation snippets | **Implemented & Verified** | Read-only guidance only; Securiq never mutates customer AWS resources. |
| 1-click Verify Fix single-resource re-scan | **Implemented & Verified** | Re-evaluates the affected resource on demand; marks resolved only when condition passes. |
| SOC 2 Trust Services Criteria & CIS AWS Foundations Benchmark v7.1.0 mapping | **Implemented & Verified** | Control mapping only; explicitly disclaim that Securiq does not grant SOC 2 certification. |
| 2-Page Buyer Security Summary PDF (Seed) & Hosted Trust Page `/trust/:slug` (Scale) | **Implemented & Verified** | Available in `ReportPage` / backend report routes per plan tier. |
| Free / Seed / Scale plan limits & multi-currency pricing | **Implemented & Verified** | Free: 1 AWS account, 1 manual scan/mo, Top 3 findings; Seed: 3 accounts; Scale: unlimited. |
| Daily scheduled scans & Slack CRITICAL regression alerts | **Partially Implemented** | Supported in architecture/plan tiers; describe as automated periodic reconciliation + Slack webhook alerts. |
| Event-driven real-time AWS change monitoring (EventBridge / CloudTrail stream) | **Planned** | Label as planned / requires additional event integration beyond the read-only IAM role. |
| Contextual attack-path / resource relationship investigation | **Planned** | Label as part of the Securiq investigation roadmap, distinct from confirmed single-resource findings. |
| AI-assisted investigation & explanation grounded in evidence | **Planned** | Clearly separate deterministic rule detection (live) from AI investigation/explanation (planned/roadmap). |
| GitHub Terraform PR auto-fixes | **Planned** | Explicitly label as planned in Scale tier / roadmap unless backend PR bot is live. |
| Azure & Google Cloud Platform (GCP) support | **Planned** | Explicitly state AWS is the initial supported provider; Azure & GCP are on the roadmap. |
| SOC 2 Type II / ISO 27001 certification badges, zero-risk guarantees, direct AWS auto-mutation | **Unsupported & Prohibited** | Never claim or display. |
