import assert from 'node:assert/strict';
import test from 'node:test';

import { createApp } from '../dist/app.js';
import { requireOrgAdmin } from '../dist/middleware/auth.js';
import { createRateLimiter } from '../dist/middleware/security.js';

test('API sets strict security headers and omits X-Powered-By', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-powered-by'), null);
  } finally {
    server.close();
  }
});

test('requireOrgAdmin blocks member role and allows owner/admin roles', () => {
  let nextCalled = false;
  const mockRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  const r1 = mockRes();
  requireOrgAdmin(
    { auth: { userId: 'u1', email: 'a@b.com', orgId: 'o1', orgName: 'Org', planTier: 'seed', role: 'member' } },
    r1,
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, false);
  assert.equal(r1.out.statusCode, 403);
  assert.equal(r1.out.body.code, 'FORBIDDEN_ROLE');

  const r2 = mockRes();
  requireOrgAdmin(
    { auth: { userId: 'u2', email: 'b@b.com', orgId: 'o1', orgName: 'Org', planTier: 'seed', role: 'owner' } },
    r2,
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, true);
});

test('createRateLimiter returns 429 RATE_LIMIT_EXCEEDED after maxRequests', async () => {
  const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2, keyPrefix: `test-rl-${Date.now()}` });
  const req = { ip: '203.0.113.5', socket: {} };
  const makeRes = () => {
    const state = { status: 200, headers: {}, body: null };
    return {
      state,
      setHeader(k, v) { state.headers[k] = v; },
      status(code) { state.status = code; return this; },
      json(payload) { state.body = payload; return this; },
    };
  };

  let passed = 0;
  await limiter(req, makeRes(), () => { passed += 1; });
  await limiter(req, makeRes(), () => { passed += 1; });
  const blockedRes = makeRes();
  await limiter(req, blockedRes, () => { passed += 1; });

  assert.equal(passed, 2);
  assert.equal(blockedRes.state.status, 429);
  assert.equal(blockedRes.state.body.code, 'RATE_LIMIT_EXCEEDED');
  assert.ok(blockedRes.state.headers['Retry-After']);
});


test('Account export and deletion endpoints enforce authentication', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  try {
    const exp = await fetch(`http://127.0.0.1:${port}/api/account/export`);
    assert.equal(exp.status, 401);

    const del = await fetch(`http://127.0.0.1:${port}/api/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmEmail: 'a@b.com', confirmPhrase: 'DELETE MY ACCOUNT' }),
    });
    assert.equal(del.status, 401);
  } finally {
    server.close();
  }
});
