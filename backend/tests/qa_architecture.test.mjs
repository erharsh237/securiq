import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateTrialPlanSwitch } from '../dist/routes/organizations.js';
import { publishMonitoringEvent, subscribeMonitoringEvents } from '../dist/monitoring/realtimeBus.js';
import { calculateInvoiceTotals, formatInvoiceNumber } from '../dist/services/billing.js';
import { isOwnerOnlyAuthorized, mapInviteRoleToDbRole } from '../dist/routes/workspaceSettings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

function walkFiles(dir, extFilter) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || extFilter.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test('apps/dashboard/src contains zero prohibited browser storage usage', () => {
  const dashboardSrc = path.join(repoRoot, 'apps', 'dashboard', 'src');
  const files = walkFiles(dashboardSrc, ['.ts', '.tsx', '.js', '.jsx']);
  assert.ok(files.length > 0, 'Expected dashboard source files');

  const violations = [];
  const forbidden = /\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    if (forbidden.test(content)) {
      violations.push(path.relative(repoRoot, file));
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Prohibited browser storage found in dashboard: ${violations.join(', ')}`
  );
});

test('apps/dashboard/src does not reference VITE_SUPABASE_SERVICE_ROLE_KEY or AWS secrets', () => {
  const dashboardSrc = path.join(repoRoot, 'apps', 'dashboard', 'src');
  const files = walkFiles(dashboardSrc, ['.ts', '.tsx', '.js', '.jsx']);
  const secretLeakPattern = /SERVICE_ROLE|AWS_SECRET_ACCESS_KEY|RAZORPAY_KEY_SECRET|SECURIQ_ADMIN_SESSION_SECRET/;

  const violations = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    if (secretLeakPattern.test(content)) {
      violations.push(path.relative(repoRoot, file));
    }
  }

  assert.deepEqual(violations, [], `Secret pattern found in frontend: ${violations.join(', ')}`);
});

test('backend app configures security headers, request ID, payload limit, rate limiters, /ready, and graceful shutdown', () => {
  const serverPath = path.join(repoRoot, 'backend', 'src', 'app.ts');
  const appSrc = fs.readFileSync(serverPath, 'utf8');
  assert.match(appSrc, /securityHeaders/);
  assert.match(appSrc, /X-Request-Id/);
  assert.match(appSrc, /apiLimiter/);
  assert.match(appSrc, /limit:\s*'256kb'/);
  assert.match(appSrc, /app\.get\('\/ready'/);
  assert.match(appSrc, /SIGTERM/);
  assert.match(appSrc, /SIGINT/);
});

test('CI workflow builds all packages and executes test suite', () => {
  const ciPath = path.join(repoRoot, '.github', 'workflows', 'ci.yml');
  const ci = fs.readFileSync(ciPath, 'utf8');
  assert.match(ci, /npm run build:all/);
  assert.match(ci, /npm test/);
});

test('evaluateTrialPlanSwitch preserves remaining trial days on upgrade and downgrade (never resets to 7)', () => {
  const now = new Date('2026-12-23T18:00:00.000Z');
  const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString();
  const twoDaysLeft = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString();

  const upgrade = evaluateTrialPlanSwitch(
    {
      plan_tier: 'seed',
      trial_started_at: fiveDaysAgo,
      trial_ends_at: twoDaysLeft,
      trial_status: 'active',
      subscription_status: 'trialing',
    },
    'scale',
    now
  );
  assert.equal(upgrade.allowed, true);
  if (upgrade.allowed) {
    assert.equal(upgrade.planTier, 'scale');
    assert.equal(upgrade.trialEndsAt, twoDaysLeft);
    assert.equal(upgrade.trialStartedAt, fiveDaysAgo);
  }

  const downgrade = evaluateTrialPlanSwitch(
    {
      plan_tier: 'scale',
      trial_started_at: fiveDaysAgo,
      trial_ends_at: twoDaysLeft,
      trial_status: 'active',
      subscription_status: 'trialing',
    },
    'seed',
    now
  );
  assert.equal(downgrade.allowed, true);
  if (downgrade.allowed) {
    assert.equal(downgrade.planTier, 'seed');
    assert.equal(downgrade.trialEndsAt, twoDaysLeft);
  }

  const expired = evaluateTrialPlanSwitch(
    {
      plan_tier: 'seed',
      trial_started_at: fiveDaysAgo,
      trial_ends_at: new Date(now.getTime() - 1000).toISOString(),
      trial_status: 'active',
      subscription_status: 'trialing',
    },
    'scale',
    now
  );
  assert.equal(expired.allowed, false);
  if (!expired.allowed) {
    assert.equal(expired.status, 403);
    assert.equal(expired.code, 'TRIAL_EXPIRED');
  }
});

test('Scale realtimeBus delivers monitoring events strictly to matching org subscribers', () => {
  const receivedA = [];
  const receivedB = [];

  const unsubA = subscribeMonitoringEvents('org-scale-a', (ev) => receivedA.push(ev));
  const unsubB = subscribeMonitoringEvents('org-scale-b', (ev) => receivedB.push(ev));

  publishMonitoringEvent('org-scale-a', {
    type: 'monitoring_event',
    orgId: 'org-scale-a',
    eventName: 'PutBucketPolicy',
    timestamp: '2026-12-23T18:00:00.000Z',
  });

  unsubA();
  unsubB();

  assert.equal(receivedA.length, 1);
  assert.equal(receivedA[0].eventName, 'PutBucketPolicy');
  assert.equal(receivedB.length, 0);
});

test('calculateInvoiceTotals applies 18% GST for INR and formatInvoiceNumber formats SQ-YYYYMM-XXXXXX', () => {
  const inr = calculateInvoiceTotals({ amountMajor: 12499, currency: 'INR' });
  assert.equal(inr.taxRatePercent, 18);
  assert.equal(inr.taxMajor, 2249.82);
  assert.equal(inr.totalMajor, 14748.82);

  const usd = calculateInvoiceTotals({ amountMajor: 149, currency: 'USD', country: 'United States' });
  assert.equal(usd.taxRatePercent, 0);
  assert.equal(usd.totalMajor, 149);

  const invNum = formatInvoiceNumber(new Date('2026-12-23T00:00:00Z'), 'ABC123');
  assert.equal(invNum, 'SQ-202612-ABC123');
});

test('Workspace Settings RBAC helpers enforce owner-only actions and safe invite role mapping', () => {
  assert.equal(isOwnerOnlyAuthorized('owner'), true);
  assert.equal(isOwnerOnlyAuthorized('admin'), false);
  assert.equal(isOwnerOnlyAuthorized('member'), false);
  assert.equal(mapInviteRoleToDbRole('admin'), 'admin');
  assert.equal(mapInviteRoleToDbRole('analyst'), 'member');
  assert.equal(mapInviteRoleToDbRole('viewer'), 'member');
});

test('AuthContext enforces 60-minute inactivity auto-logout without browser storage', () => {
  const authCtx = fs.readFileSync(
    path.join(repoRoot, 'apps', 'dashboard', 'src', 'context', 'AuthContext.tsx'),
    'utf8'
  );
  assert.match(authCtx, /INACTIVITY_TIMEOUT_MS\s*=\s*60\s*\*\s*60\s*\*\s*1000/);
  assert.match(authCtx, /\/login\?reason=inactivity/);
});
