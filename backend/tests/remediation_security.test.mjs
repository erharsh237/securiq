import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../dist/app.js';
import {
  authorizeApiAccess,
  authorizeAwsAccountConnection,
  authorizeFeature,
  authorizeManualScan,
  authorizeScheduledMonitoring,
  authorizeWebhookAccess,
} from '../dist/billing/entitlements/index.js';
import {
  assertSafePublicDestination,
  isPrivateOrReservedIp,
  isSafeWebhookUrl,
} from '../dist/services/webhooks.js';

function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('Centralized entitlements block expired, cancelled, past_due, and unactivated orgs across all features', () => {
  for (const state of [
    { planTier: 'scale', hasActiveAccess: false, trialStatus: 'expired', subscriptionStatus: 'expired' },
    { planTier: 'scale', hasActiveAccess: false, trialStatus: 'cancelled', subscriptionStatus: 'cancelled' },
    { planTier: 'seed', hasActiveAccess: false, trialStatus: 'not_started', subscriptionStatus: 'past_due' },
  ]) {
    assert.equal(authorizeManualScan(state).allowed, false);
    assert.equal(authorizeScheduledMonitoring(state).allowed, false);
    assert.equal(authorizeApiAccess(state).allowed, false);
    assert.equal(authorizeWebhookAccess(state).allowed, false);
    assert.equal(authorizeAwsAccountConnection(state, 0).allowed, false);
  }
});

test('Centralized entitlements enforce Seed (3 AWS, manual only) vs Scale (5 AWS, full automation)', () => {
  const seedActive = {
    planTier: 'seed',
    hasActiveAccess: true,
    trialStatus: 'active',
    subscriptionStatus: 'trialing',
  };
  assert.equal(authorizeManualScan(seedActive).allowed, true);
  assert.equal(authorizeAwsAccountConnection(seedActive, 2).allowed, true);
  assert.equal(authorizeAwsAccountConnection(seedActive, 3).allowed, false);
  assert.equal(authorizeScheduledMonitoring(seedActive).allowed, false);
  assert.equal(authorizeApiAccess(seedActive).allowed, false);
  assert.equal(authorizeWebhookAccess(seedActive).allowed, false);
  assert.equal(authorizeFeature(seedActive, 'slackAlerts').allowed, false);

  const scaleActive = {
    planTier: 'scale',
    hasActiveAccess: true,
    trialStatus: 'converted',
    subscriptionStatus: 'active',
  };
  assert.equal(authorizeAwsAccountConnection(scaleActive, 4).allowed, true);
  assert.equal(authorizeAwsAccountConnection(scaleActive, 5).allowed, false);
  assert.equal(authorizeScheduledMonitoring(scaleActive).allowed, true);
  assert.equal(authorizeApiAccess(scaleActive).allowed, true);
  assert.equal(authorizeWebhookAccess(scaleActive).allowed, true);
});

test('SSRF guards block IPv4-mapped IPv6, CGNAT, ULA, link-local, metadata, and credentialed URLs', async () => {
  for (const badIp of [
    '127.0.0.1',
    '::1',
    '::ffff:127.0.0.1',
    '169.254.169.254',
    '10.0.0.5',
    '172.16.0.1',
    '192.168.1.1',
    '100.64.0.1',
    'fe80::1',
    'fc00::1',
  ]) {
    assert.equal(isPrivateOrReservedIp(badIp), true, `Expected ${badIp} to be blocked`);
  }
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);
  assert.equal(isSafeWebhookUrl('https://user:pass@example.com/hook'), false);
  assert.equal(isSafeWebhookUrl('https://[::ffff:127.0.0.1]/hook'), false);
  await assert.rejects(() => assertSafePublicDestination('https://127.0.0.1/hook'));
});

test('Backend API enforces HSTS, Permissions-Policy, CSP, and X-Request-Id on responses', async () => {
  const srv = await startTestServer();
  try {
    const resp = await fetch(`${srv.baseUrl}/health`);
    assert.equal(resp.status, 200);
    assert.ok(resp.headers.get('strict-transport-security')?.includes('max-age=63072000'));
    assert.ok(resp.headers.get('permissions-policy')?.includes('camera=()'));
    assert.ok(resp.headers.get('content-security-policy')?.includes("default-src 'none'"));
    assert.ok(resp.headers.get('x-request-id'));
  } finally {
    await srv.close();
  }
});
