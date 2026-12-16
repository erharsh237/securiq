# Continuous Monitoring & Rule Coverage

- **Monitoring Modes:** `active` (EventBridge + periodic reconciliation), `reconciliation_only` (periodic API reconciliation), `degraded`, `paused`, `connection_error`.
- **Evaluated AWS Rules (`Seed Top 10`):** `IAM-01` (Root MFA/keys), `IAM-02` (Admin MFA), `IAM-03` (90-day unused keys), `S3-01` (Block Public Access), `S3-02` (Default SSE), `EC2-01` (Open ports 22/3389/5432/3306), `EC2-02` (EBS default encryption), `RDS-01` (Public RDS), `RDS-02` (RDS backups & encryption), `LOG-01` (Multi-region CloudTrail).
- **Remediation & Verification:** Terraform HCL and AWS CLI snippets are read-only guidance; `Verify Fix` performs a fresh targeted AWS evaluation before marking a finding `RESOLVED`.
