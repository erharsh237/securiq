import assert from 'node:assert/strict';
import test from 'node:test';

import { getPlanEntitlements } from '../dist/billing/entitlements/index.js';
import { generateGroundedExplanation } from '../dist/intelligence/aiProvider.js';
import { verifyEventIngestionSecret } from '../dist/monitoring/eventIngestion.js';
import { deriveHonestMonitoringStatus } from '../dist/monitoring/monitoringOrchestrator.js';
import { awsAdapter } from '../dist/providers/aws/awsAdapter.js';
import {
  computeFindingRiskScore,
  resolveNextLifecycleState,
} from '../dist/security/detection/lifecycle.js';
import { createApp } from '../dist/app.js';

test('AwsProviderAdapter normalizes EventBridge CloudTrail payload and rejects malformed events', () => {
  const normalized = awsAdapter.normalizeEvent({
    id: 'evt-12345',
    account: '123456789012',
    region: 'us-east-1',
    time: '2026-12-15T10:00:00Z',
    detail: {
      eventSource: 's3.amazonaws.com',
      eventName: 'PutBucketPublicAccessBlock',
      requestParameters: { bucketName: 'prod-uploads' },
    },
  });

  assert.ok(normalized);
  assert.equal(normalized.provider, 'aws');
  assert.equal(normalized.providerEventId, 'evt-12345');
  assert.equal(normalized.accountExternalRef, '123456789012');
  assert.equal(normalized.affectedResourceArn, 'arn:aws:s3:::prod-uploads');
  assert.equal(awsAdapter.normalizeEvent({ invalid: true }), null);
});

test('deriveHonestMonitoringStatus distinguishes active, reconciliation_only, degraded, paused, and connection_error', () => {
  assert.equal(deriveHonestMonitoringStatus({ status: 'error' }), 'connection_error');
  assert.equal(deriveHonestMonitoringStatus({ status: 'connected', monitoring_mode: 'paused' }), 'paused');
  assert.equal(deriveHonestMonitoringStatus({ status: 'connected', last_error: 'AccessDenied' }), 'degraded');
  assert.equal(
    deriveHonestMonitoringStatus({
      status: 'connected',
      event_bus_configured: true,
      monitoring_mode: 'event_driven_and_reconciliation',
    }),
    'active'
  );
  assert.equal(deriveHonestMonitoringStatus({ status: 'connected' }), 'reconciliation_only');
});

test('Finding lifecycle state machine and risk scoring handle regressions and Verify Fix accurately', () => {
  assert.equal(
    resolveNextLifecycleState({ previousStatus: 'PASS', newStatus: 'FAIL', isVerifyFix: false }),
    'REGRESSED'
  );
  assert.equal(
    resolveNextLifecycleState({ previousStatus: 'FAIL', newStatus: 'FAIL', isVerifyFix: true }),
    'STILL_OPEN'
  );
  assert.equal(
    resolveNextLifecycleState({ previousStatus: 'FAIL', newStatus: 'PASS', isVerifyFix: true }),
    'RESOLVED'
  );

  const criticalExposed = computeFindingRiskScore({
    severity: 'CRITICAL',
    publicExposure: true,
    regressionCount: 1,
  });
  assert.ok(criticalExposed >= 95 && criticalExposed <= 100);
});

test('Grounded AI intelligence service never claims compliance certification and uses deterministic fallback', async () => {
  const explanation = await generateGroundedExplanation({
    ruleId: 'S3-01',
    title: 'Block Public Access disabled',
    severity: 'CRITICAL',
    resourceArn: 'arn:aws:s3:::acme-public',
    region: 'us-east-1',
    evidence: { blockPublicAccessEnabled: false },
  });

  assert.equal(explanation.provider, 'deterministic');
  assert.match(explanation.whatIsWrong, /S3-01/);
  assert.match(explanation.disclaimer, /deterministic/i);
});

test('Server-side plan entitlements enforce Seed vs Scale limits (two-plan model)', () => {
  const seed = getPlanEntitlements('seed');
  const scale = getPlanEntitlements('scale');

  assert.equal(seed.maxAwsAccounts, 3);
  assert.equal(seed.automatedScanning, false);
  assert.equal(seed.slackAlerts, false);
  assert.equal(seed.apiAccess, false);
  assert.equal(seed.webhooksEnabled, false);
  assert.equal(seed.buyerPdfExport, true);
  assert.equal(seed.hostedTrustCenter, false);

  assert.equal(scale.maxAwsAccounts, 5);
  assert.equal(scale.automatedScanning, true);
  assert.equal(scale.slackAlerts, true);
  assert.equal(scale.apiAccess, true);
  assert.equal(scale.webhooksEnabled, true);
  assert.equal(scale.hostedTrustCenter, true);
  assert.equal(scale.githubPrAutomation, true);
});

test('Event ingestion secret verification rejects empty or mismatched secrets', () => {
  process.env.SECURIQ_EVENT_INGESTION_SECRET = 'test-secret-123';
  assert.equal(verifyEventIngestionSecret('test-secret-123'), true);
  assert.equal(verifyEventIngestionSecret('wrong-secret'), false);
  assert.equal(verifyEventIngestionSecret(undefined), false);
});

test('New Express endpoints enforce authentication and event secret checks', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  try {
    for (const path of ['/api/assets', '/api/monitoring/health', '/api/investigations', '/api/activity']) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      assert.equal(res.status, 401, `${path} should require authentication`);
    }

    const ingestRes = await fetch(`http://127.0.0.1:${port}/api/monitoring/events/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(ingestRes.status, 401);
  } finally {
    server.close();
  }
});


import { generateQuestionnaireAnswers } from '../dist/compliance/questionnaire/questionnaireService.js';
import { analyzeTerraformHcl } from '../dist/remediation/terraformGuard/analyzer.js';
import { deriveAttackPathStoriesFromFindings } from '../dist/security/investigations/investigationEngine.js';

test('Who Changed What extracts IAM principal and plain-English summary from CloudTrail EventBridge event', () => {
  const ev = awsAdapter.normalizeEvent({
    id: 'evt-blame-1',
    account: '123456789012',
    region: 'us-east-1',
    detail: {
      eventSource: 's3.amazonaws.com',
      eventName: 'PutBucketPublicAccessBlock',
      userIdentity: { type: 'IAMUser', userName: 'alex' },
      requestParameters: { bucketName: 'prod-uploads' },
    },
  });

  assert.equal(ev?.actorIdentity, 'IAMUser alex');
  assert.match(ev?.plainEnglishSummary || '', /IAMUser alex ran PutBucketPublicAccessBlock/);
});

test('deriveAttackPathStoriesFromFindings builds 3-step chain only from observed findings', () => {
  const stories = deriveAttackPathStoriesFromFindings([
    { id: 'f1', rule_id: 'EC2-01', resource_arn: 'sg-123', region: 'us-east-1' },
    { id: 'f2', rule_id: 'RDS-01', resource_arn: 'arn:aws:rds:us-east-1:123:db:prod', region: 'us-east-1' },
  ]);

  assert.equal(stories.length, 1);
  assert.equal(stories[0].steps.length, 3);
  assert.match(stories[0].breakingFix, /sg-123/);
});

test('Vendor Questionnaire Auto-Answer reports PASS, FAIL, and NOT_ASSESSED honestly', () => {
  const answers = generateQuestionnaireAnswers({
    questions: [
      'Is MFA enforced on the AWS root account and IAM administrators?',
      'Are S3 buckets blocked from public access?',
      'Do you run annual tabletop exercises?',
    ],
    findings: [
      { rule_id: 'IAM-01', status: 'PASS' },
      { rule_id: 'S3-01', status: 'FAIL' },
    ],
    lastScannedAt: '2026-12-15T10:00:00Z',
  });

  assert.equal(answers[0].status, 'PASS');
  assert.equal(answers[1].status, 'FAIL');
  assert.equal(answers[2].status, 'NOT_ASSESSED');
});

test('Pre-Deploy Terraform PR Guard catches risky HCL and passes clean HCL', () => {
  const bad = analyzeTerraformHcl('resource "aws_db_instance" "x" {\n  publicly_accessible = true\n}');
  assert.equal(bad.passed, false);
  assert.equal(bad.issues[0].ruleId, 'RDS-01');

  const good = analyzeTerraformHcl('resource "aws_db_instance" "x" {\n  publicly_accessible = false\n}');
  assert.equal(good.passed, true);
});
