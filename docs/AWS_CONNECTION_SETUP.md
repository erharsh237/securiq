# AWS Connection & EventBridge Setup

1. **Read-Only IAM Role:** Deploy the 1-click CloudFormation template from `/onboarding` or `/connect` (`SecurityAudit` + `ViewOnlyAccess` + server-generated UUIDv4 `sts:ExternalId`, 900s STS sessions, zero static keys).
2. **Optional Event-Driven Monitoring:** Configure an Amazon EventBridge rule in your AWS account matching CloudTrail Management Events (`IAM`, `S3`, `EC2`, `RDS`, `CloudTrail`) and forward to `POST https://<api-host>/api/monitoring/events/ingest` with header `x-securiq-event-secret`. Without EventBridge configured, Securiq honestly reports status as **Reconciliation Only**.
