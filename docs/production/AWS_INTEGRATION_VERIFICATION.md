# Securiq AWS Integration Verification

## 1. Cross-Account Trust Model
- **Mechanism:** `STS AssumeRole` with customer AWS Account ID, IAM Role ARN, and server-generated `ExternalId` (`backend/src/aws/awsClient.ts`).
- **Verification:** Calls `sts:GetCallerIdentity` on assumed credentials and validates CloudFormation template enforces `ExternalId` + read-only policies while rejecting write actions.
- **Credential Handling:** Temporary STS credentials remain strictly server-side; zero AWS secrets appear in frontend bundles (`qa_architecture.test.mjs`).

## 2. Scanner & Collector Coverage Inventory
| Component | File | Resource / Domain | Test Status |
|---|---|---|---|
| S3 Collector & Scanner | `backend/src/collectors/s3Collector.ts`, `backend/src/scanners/s3Scanner.ts` | S3 public access, encryption, bucket policies | **VERIFIED** (unit tests) / **BLOCKED** (live AWS) |
| IAM Collector & Scanner | `backend/src/collectors/iamCollector.ts`, `backend/src/scanners/iamScanner.ts` | Root MFA, root access keys, permissive IAM policies | **VERIFIED** (unit tests) / **BLOCKED** (live AWS) |
| Security Group Scanner | `backend/src/collectors/ec2Collector.ts`, `backend/src/scanners/sgScanner.ts` | `0.0.0.0/0` ingress on SSH/RDP/DB ports | **VERIFIED** (unit tests) / **BLOCKED** (live AWS) |
| Logging Scanner | `backend/src/collectors/cloudtrailCollector.ts`, `backend/src/scanners/loggingScanner.ts` | Multi-region CloudTrail audit logging | **VERIFIED** (unit tests) / **BLOCKED** (live AWS) |
| Encryption Scanner | `backend/src/collectors/rdsCollector.ts`, `backend/src/scanners/encryptionScanner.ts` | RDS & volume encryption at rest | **VERIFIED** (unit tests) / **BLOCKED** (live AWS) |
| Terraform PR Guard | `backend/src/remediation/terraformGuard/` | Pre-deploy HCL risk detection | **VERIFIED** (unit tests) |
| EventBridge Ingestion | `backend/src/monitoring/eventIngestion.ts`, `backend/src/providers/` | CloudTrail EventBridge normalization & secret verification | **VERIFIED** (unit & route tests) |

## 3. Unverified Live AWS Functionality
End-to-end execution against a live customer AWS account (`STS AssumeRole` + live EC2/S3/IAM/RDS API calls) has not been executed in this local environment due to absence of live AWS credentials.
