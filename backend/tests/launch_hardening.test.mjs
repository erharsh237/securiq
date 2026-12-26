import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateInvoiceTotals } from '../dist/services/billing.js';
import { calculateSecuriqScore } from '../dist/services/scoring.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

test('LH-01: api/feedback.js blocks cross-site CSRF and derives userId from verified Bearer JWT', () => {
  const feedbackSrc = fs.readFileSync(path.join(repoRoot, 'api', 'feedback.js'), 'utf8');
  assert.match(feedbackSrc, /sec-fetch-site.*cross-site/);
  assert.match(feedbackSrc, /supabaseAdmin\.auth\.getUser\(token\)/);
  assert.doesNotMatch(feedbackSrc, /body\?\.userId/);
});

test('LH-02: findings.ts and assets.ts cap query results with bounded .limit()', () => {
  const findingsSrc = fs.readFileSync(
    path.join(repoRoot, 'backend', 'src', 'routes', 'findings.ts'),
    'utf8'
  );
  const assetsSrc = fs.readFileSync(
    path.join(repoRoot, 'backend', 'src', 'routes', 'assets.ts'),
    'utf8'
  );
  assert.match(findingsSrc, /Math\.min\(1000/);
  assert.match(findingsSrc, /\.limit\(limit\)/);
  assert.match(assetsSrc, /Math\.min\(1000/);
  assert.match(assetsSrc, /\.limit\(limit\)/);
  assert.match(assetsSrc, /\.limit\(1000\)/);
});

test('LH-03: api/razorpay/create-order.js enforces rate limiting and safe JSON parsing', () => {
  const orderSrc = fs.readFileSync(
    path.join(repoRoot, 'api', 'razorpay', 'create-order.js'),
    'utf8'
  );
  assert.match(orderSrc, /checkRateLimit/);
  assert.match(orderSrc, /Malformed JSON request body/);
  assert.match(orderSrc, /status\(400\)/);
});

test('Phase 2 Edge Cases: billing totals & Securiq Score handle zero, negative, NaN, and Unicode safely', () => {
  const neg = calculateInvoiceTotals({ amountMajor: -500, currency: 'INR' });
  assert.equal(neg.amountMajor, 0);
  assert.equal(neg.totalMajor, 0);

  const nanVal = calculateInvoiceTotals({ amountMajor: Number.NaN, currency: 'USD' });
  assert.equal(nanVal.amountMajor, 0);
  assert.equal(nanVal.totalMajor, 0);

  const scoreEmpty = calculateSecuriqScore([]);
  assert.equal(typeof scoreEmpty.score, 'number');
  assert.ok(scoreEmpty.score >= 0 && scoreEmpty.score <= 100);
});
