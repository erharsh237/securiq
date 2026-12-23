# AWS Integration Security Audit

- **Trust Model:** `STS AssumeRole` using customer Role ARN, Account ID, and server-generated UUIDv4 `ExternalId`, verified via `sts:GetCallerIdentity` (`backend/src/config/awsClient.ts`).
- **Least Privilege:** CloudFormation template (`backend/src/services/cloudformation.ts`) enforces `ExternalId` and read-only collector permissions; write actions are rejected in unit tests.
- **Credential Isolation:** Zero AWS credentials in frontend source or `dist/` bundles (`qa_architecture.test.mjs`).
- **Live AWS Verification:** **BLOCKED** (requires dedicated test AWS account credentials for live `STS AssumeRole`).
