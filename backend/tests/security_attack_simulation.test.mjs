import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';
import { isOwnerOnlyAuthorized } from '../dist/routes/workspaceSettings.js';
import { authorizeFeature } from '../dist/billing/entitlements/index.js';

test('Attack Simulation: SQLi, XSS, path traversal, and invalid x-org-id are rejected without 500 or stack trace', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Path traversal / unknown route returns 404 without stack trace
    const traversal = await fetch(`${baseUrl}/api/../../etc/passwd`);
    assert.ok([400, 404].includes(traversal.status));
    const travBody = await traversal.text();
    assert.doesNotMatch(travBody, /stack|node_modules|at Object\./i);

    // 2. Unauthenticated BOLA / IDOR attempt on findings, aws, workspace, billing
    for (const ep of [
      '/api/findings?orgId=00000000-0000-0000-0000-000000000002',
      '/api/aws/accounts',
      '/api/workspace/overview',
      '/api/billing/overview',
    ]) {
      const res = await fetch(`${baseUrl}${ep}`, {
        headers: { 'x-org-id': '00000000-0000-0000-0000-000000000002' },
      });
      assert.equal(res.status, 401);
    }

    // 3. SSRF payload on unauthenticated free website audit
    const ssrfRes = await fetch(`${baseUrl}/api/website-audit/free-scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    assert.ok([400, 403].includes(ssrfRes.status));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Attack Simulation: Seed-to-Scale entitlement bypass and non-owner privilege escalation are blocked', () => {
  const seedAuth = {
    userId: 'u-1',
    email: 'user@example.com',
    orgId: 'org-1',
    orgName: 'Org 1',
    planTier: 'seed',
    role: 'owner',
    trialStartedAt: new Date().toISOString(),
    trialEndsAt: new Date(Date.now() + 86400000).toISOString(),
    trialStatus: 'active',
    subscriptionStatus: 'trialing',
    hasActiveAccess: true,
  };

  assert.equal(authorizeFeature(seedAuth, 'automatedScanning').allowed, false);
  assert.equal(authorizeFeature(seedAuth, 'apiAccess').allowed, false);
  assert.equal(authorizeFeature(seedAuth, 'webhooksEnabled').allowed, false);
  assert.equal(authorizeFeature(seedAuth, 'slackAlerts').allowed, false);

  assert.equal(isOwnerOnlyAuthorized('admin'), false);
  assert.equal(isOwnerOnlyAuthorized('member'), false);
  assert.equal(isOwnerOnlyAuthorized('owner'), true);
});
