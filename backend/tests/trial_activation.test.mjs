import assert from 'node:assert/strict';
import test from 'node:test';

import {
  generateSystemUsername,
  generateTemporaryPassword,
  hashTemporaryPassword,
} from '../dist/routes/trials.js';
import { buildWelcomeEmailHtml, sendWelcomeTrialEmail } from '../dist/services/emailService.js';

test('System username generation normalizes email and stays unique', () => {
  const u1 = generateSystemUsername('Jane.Doe+dev@Acme.io');
  const u2 = generateSystemUsername('Jane.Doe+dev@Acme.io');
  assert.ok(u1.startsWith('sq_'));
  assert.match(u1, /^sq_[a-z0-9]+_[a-f0-9]{6}$/);
  assert.notEqual(u1, u2);
});

test('Temporary password meets strong policy and hashes with SHA-256', () => {
  const pw = generateTemporaryPassword();
  assert.ok(pw.length >= 14);
  assert.match(pw, /[A-Z]/);
  assert.match(pw, /[a-z]/);
  assert.match(pw, /[0-9]/);
  assert.match(pw, /[^A-Za-z0-9]/);
  const hash = hashTemporaryPassword(pw);
  assert.notEqual(hash, pw);
  assert.equal(hash.length, 64);
});

test('Welcome email HTML includes plan, username, temp password, and dashboard URL', () => {
  const html = buildWelcomeEmailHtml({
    to: 'founder@acme.io',
    planName: 'Scale',
    username: 'sq_founder_abc123',
    tempPassword: 'Temp!Password99',
    trialEndsAtIso: '2026-12-27T00:00:00.000Z',
    dashboardUrl: 'http://localhost:5173',
  });
  assert.ok(html.includes('Scale'));
  assert.ok(html.includes('sq_founder_abc123'));
  assert.ok(html.includes('Temp!Password99'));
  assert.ok(html.includes('http://localhost:5173/login'));
  assert.ok(html.includes('Welcome to Securiq'));
});

test('sendWelcomeTrialEmail honestly reports pending_config when RESEND_API_KEY is unset', async () => {
  const prev = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    const res = await sendWelcomeTrialEmail({
      to: 'founder@acme.io',
      planName: 'Seed',
      username: 'sq_founder_abc123',
      tempPassword: 'Temp!Password99',
      trialEndsAtIso: '2026-12-27T00:00:00.000Z',
      dashboardUrl: 'http://localhost:5173',
    });
    assert.equal(res.status, 'pending_config');
    assert.ok(res.error);
  } finally {
    if (prev !== undefined) process.env.RESEND_API_KEY = prev;
  }
});
