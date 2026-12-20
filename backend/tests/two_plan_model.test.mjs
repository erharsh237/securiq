import assert from 'node:assert/strict';
import test from 'node:test';

import { getPlanEntitlements } from '../dist/billing/entitlements/index.js';
import { computeEffectiveTrialState, normalizePlanTier } from '../dist/middleware/auth.js';
import { generateRawApiKey, hashApiKey } from '../dist/services/apiKeys.js';
import { isSafeWebhookUrl, signWebhookPayload } from '../dist/services/webhooks.js';

test('Seed plan entitlements enforce manual-only, 3 AWS accounts, 7-day trial', () => {
  const seed = getPlanEntitlements('seed');
  assert.equal(seed.trialDays, 7);
  assert.equal(seed.maxAwsAccounts, 3);
  assert.equal(seed.manualScanning, true);
  assert.equal(seed.automatedScanning, false);
  assert.equal(seed.scheduledReconciliation, false);
  assert.equal(seed.eventDrivenIngestion, false);
  assert.equal(seed.slackAlerts, false);
  assert.equal(seed.emailSecurityAlerts, false);
  assert.equal(seed.inAppSecurityEvents, false);
  assert.equal(seed.apiAccess, false);
  assert.equal(seed.webhooksEnabled, false);
});

test('Scale plan entitlements enforce automated monitoring, 5 AWS accounts, API & webhooks', () => {
  const scale = getPlanEntitlements('scale');
  assert.equal(scale.trialDays, 7);
  assert.equal(scale.maxAwsAccounts, 5);
  assert.equal(scale.manualScanning, true);
  assert.equal(scale.automatedScanning, true);
  assert.equal(scale.scheduledReconciliation, true);
  assert.equal(scale.slackAlerts, true);
  assert.equal(scale.emailSecurityAlerts, true);
  assert.equal(scale.apiAccess, true);
  assert.equal(scale.webhooksEnabled, true);
});

test('Legacy free plan tier normalizes safely to seed', () => {
  assert.equal(normalizePlanTier('free'), 'seed');
  assert.equal(normalizePlanTier(undefined), 'seed');
  assert.equal(normalizePlanTier('scale'), 'scale');
});

test('Trial lifecycle computes active, expiring_soon, expired, converted, and cancelled states', () => {
  const inFiveDays = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const inOneDay = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  assert.equal(
    computeEffectiveTrialState({ trial_ends_at: inFiveDays, subscription_status: 'trialing' }).trialStatus,
    'active'
  );
  assert.equal(
    computeEffectiveTrialState({ trial_ends_at: inOneDay, subscription_status: 'trialing' }).trialStatus,
    'expiring_soon'
  );
  const expired = computeEffectiveTrialState({ trial_ends_at: yesterday, subscription_status: 'trialing' });
  assert.equal(expired.trialStatus, 'expired');
  assert.equal(expired.hasActiveAccess, false);

  const converted = computeEffectiveTrialState({ subscription_status: 'active', trial_status: 'converted' });
  assert.equal(converted.hasActiveAccess, true);
  assert.equal(converted.subscriptionStatus, 'active');

  const cancelled = computeEffectiveTrialState({ subscription_status: 'cancelled', trial_status: 'cancelled' });
  assert.equal(cancelled.hasActiveAccess, false);
});

test('API keys are prefixed sq_live_ and hashed with SHA-256', () => {
  const generated = generateRawApiKey();
  assert.ok(generated.rawKey.startsWith('sq_live_'));
  assert.ok(generated.keyPrefix.startsWith('sq_live_'));
  assert.notEqual(generated.keyHash, generated.rawKey);
  assert.equal(hashApiKey(generated.rawKey), generated.keyHash);
});

test('Webhook URL validation blocks private/HTTP endpoints and allows public HTTPS', () => {
  assert.equal(isSafeWebhookUrl('https://example.com/webhooks/securiq'), true);
  assert.equal(isSafeWebhookUrl('http://example.com/webhooks/securiq'), false);
  assert.equal(isSafeWebhookUrl('https://localhost/webhook'), false);
  assert.equal(isSafeWebhookUrl('https://127.0.0.1/webhook'), false);
  assert.equal(isSafeWebhookUrl('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeWebhookUrl('https://192.168.1.10/hook'), false);
});

test('Webhook payload HMAC-SHA256 signing is deterministic', () => {
  const sig1 = signWebhookPayload('{"type":"scan.completed"}', 'secret_hash', '1700000000');
  const sig2 = signWebhookPayload('{"type":"scan.completed"}', 'secret_hash', '1700000000');
  const sig3 = signWebhookPayload('{"type":"scan.failed"}', 'secret_hash', '1700000000');
  assert.equal(sig1, sig2);
  assert.notEqual(sig1, sig3);
  assert.equal(sig1.length, 64);
});
