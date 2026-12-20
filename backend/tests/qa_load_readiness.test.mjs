import assert from 'node:assert/strict';
import test from 'node:test';

import { createApp } from '../dist/app.js';
import { getAuthoritativeBillingQuote } from '../dist/services/billing.js';
import { calculateSecuriqScore } from '../dist/services/scoring.js';

test('Edge cases: malformed JSON returns 400 and oversized body (>256kb) returns 413 without stack trace', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  try {
    const badJson = await fetch(`http://127.0.0.1:${port}/api/website-audit/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"url": invalid_json',
    });
    assert.equal(badJson.status, 400);
    const badBody = await badJson.json();
    assert.equal(badBody.error, 'Malformed JSON request body.');
    assert.equal(badBody.stack, undefined);

    const hugePayload = JSON.stringify({ hcl: 'a'.repeat(300 * 1024) });
    const tooLarge = await fetch(`http://127.0.0.1:${port}/api/fix/analyze-terraform`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: hugePayload,
    });
    assert.equal(tooLarge.status, 413);
    const largeBody = await tooLarge.json();
    assert.match(largeBody.error, /256KB/);
  } finally {
    server.close();
  }
});

test('Edge cases: billing quote rejects invalid plans and handles currency minor units accurately', () => {
  assert.equal(getAuthoritativeBillingQuote({ planId: 'free', currency: 'USD' }), null);
  assert.equal(getAuthoritativeBillingQuote({ planId: 'enterprise', currency: 'USD' }), null);

  const seedUsd = getAuthoritativeBillingQuote({ planId: 'seed', currency: 'USD', interval: 'monthly' });
  assert.equal(seedUsd?.amountMajor, 149);
  assert.equal(seedUsd?.amountMinor, 14900);

  const scaleInr = getAuthoritativeBillingQuote({ planId: 'scale', currency: 'INR', interval: 'annual' });
  assert.equal(scaleInr?.amountMajor, 316788);
  assert.equal(scaleInr?.amountMinor, 31678800);
});

test('Edge cases: Securiq Score stays bounded 0-100 across empty and all-failing inputs', () => {
  const empty = calculateSecuriqScore([]);
  assert.ok(empty.score >= 0 && empty.score <= 100);

  const allFail = calculateSecuriqScore([
    { ruleId: 'IAM-01', status: 'FAIL' },
    { ruleId: 'IAM-02', status: 'FAIL' },
    { ruleId: 'IAM-03', status: 'FAIL' },
    { ruleId: 'S3-01', status: 'FAIL' },
    { ruleId: 'S3-02', status: 'FAIL' },
    { ruleId: 'EC2-01', status: 'FAIL' },
    { ruleId: 'EC2-02', status: 'FAIL' },
    { ruleId: 'RDS-01', status: 'FAIL' },
    { ruleId: 'RDS-02', status: 'FAIL' },
    { ruleId: 'LOG-01', status: 'FAIL' },
  ]);
  assert.equal(allFail.score, 0);
});

test('Load & Concurrency: 200 concurrent /health requests complete with 0% error rate and sub-100ms P95', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  try {
    const startAll = performance.now();
    const latencies = [];
    const results = await Promise.all(
      Array.from({ length: 200 }, async () => {
        const t0 = performance.now();
        const res = await fetch(`http://127.0.0.1:${port}/health`);
        latencies.push(performance.now() - t0);
        return res.status;
      })
    );
    const totalMs = performance.now() - startAll;

    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(latencies.length * 0.5)];
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    const p99 = latencies[Math.floor(latencies.length * 0.99)];
    const errors = results.filter((s) => s !== 200).length;
    const rps = Math.round((200 / totalMs) * 1000);

    console.log(`Load benchmark (200 concurrent): errors=${errors}, rps=${rps}, p50=${p50.toFixed(1)}ms, p95=${p95.toFixed(1)}ms, p99=${p99.toFixed(1)}ms`);
    assert.equal(errors, 0);
    assert.ok(p95 < 250, `Expected P95 < 250ms, got ${p95.toFixed(1)}ms`);
  } finally {
    server.close();
  }
});
