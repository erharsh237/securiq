import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../dist/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const APPROVED_PUBLIC_FRONTEND_ROUTES = new Set([
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/website-audit',
  '/trust',
  '/trust/:slug',
  '*',
]);

test('Deny-by-default: every non-public route in apps/dashboard/src/App.tsx is wrapped in RequireAuth', () => {
  const appTsxPath = path.join(repoRoot, 'apps', 'dashboard', 'src', 'App.tsx');
  const content = fs.readFileSync(appTsxPath, 'utf8');

  const routeRegex = /<Route\s+path="([^"]+)"\s+element=\{([^}]+(?:\{[^}]*\}[^}]*)?)\}\s*\/>/g;
  const discovered = [];
  const unprotected = [];

  for (const match of content.matchAll(routeRegex)) {
    const routePath = match[1];
    const elementExpr = match[2];
    discovered.push(routePath);

    if (!APPROVED_PUBLIC_FRONTEND_ROUTES.has(routePath) && !elementExpr.includes('<RequireAuth>')) {
      unprotected.push(`${routePath} -> ${elementExpr}`);
    }
  }

  assert.ok(discovered.length >= 40, `Expected >=40 routes in App.tsx, found ${discovered.length}`);
  assert.deepEqual(
    unprotected,
    [],
    `Unprotected non-public frontend routes detected: ${unprotected.join('; ')}`
  );
});

test('RequireAuth preserves returnTo and Login validates against open redirects', () => {
  const appTsx = fs.readFileSync(path.join(repoRoot, 'apps', 'dashboard', 'src', 'App.tsx'), 'utf8');
  const loginTsx = fs.readFileSync(path.join(repoRoot, 'apps', 'dashboard', 'src', 'Login.tsx'), 'utf8');

  assert.match(appTsx, /\?returnTo=\$\{encodeURIComponent\(intended\)\}/);
  assert.match(loginTsx, /!rawReturnTo\.startsWith\('\/\/'\)/);
  assert.match(loginTsx, /!rawReturnTo\.includes\(':\/\/'\)/);
});

test('All protected backend API endpoints reject unauthenticated requests with 401 and set Cache-Control: no-store', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const protectedEndpoints = [
    ['GET', '/api/account/export'],
    ['DELETE', '/api/account'],
    ['GET', '/api/organizations'],
    ['POST', '/api/organizations'],
    ['GET', '/api/organizations/settings'],
    ['GET', '/api/organizations/members'],
    ['POST', '/api/organizations/switch-trial-plan'],
    ['GET', '/api/aws/onboarding'],
    ['GET', '/api/aws/accounts'],
    ['POST', '/api/aws/connect'],
    ['GET', '/api/assets'],
    ['GET', '/api/findings'],
    ['POST', '/api/scan'],
    ['GET', '/api/scan/history'],
    ['GET', '/api/monitoring/health'],
    ['POST', '/api/monitoring/reconcile'],
    ['GET', '/api/monitoring/stream'],
    ['POST', '/api/monitoring/mode'],
    ['GET', '/api/monitoring/eventbridge-template'],
    ['GET', '/api/investigations'],
    ['GET', '/api/activity'],
    ['GET', '/api/report/summary'],
    ['POST', '/api/report/questionnaire'],
    ['GET', '/api/billing/overview'],
    ['POST', '/api/billing/cancel'],
    ['POST', '/api/billing/reactivate'],
    ['POST', '/api/billing/downgrade'],
    ['POST', '/api/billing/payment-methods'],
    ['GET', '/api/workspace/overview'],
    ['PATCH', '/api/workspace/general'],
    ['POST', '/api/workspace/invitations'],
    ['PATCH', '/api/workspace/security'],
    ['PUT', '/api/workspace/monitoring-preferences'],
    ['GET', '/api/workspace/audit-logs'],
    ['GET', '/api/workspace/export'],
    ['POST', '/api/workspace/transfer-ownership'],
    ['DELETE', '/api/workspace'],
    ['GET', '/api/api-keys'],
    ['POST', '/api/api-keys'],
    ['GET', '/api/webhooks'],
    ['POST', '/api/webhooks'],
    ['GET', '/api/website-audit/history'],
    ['POST', '/api/website-audit/scan'],
    ['GET', '/api/v1/findings'],
    ['GET', '/api/v1/accounts'],
    ['GET', '/api/v1/score'],
  ];

  try {
    for (const [method, endpoint] of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'POST' ? '{}' : undefined,
      });
      assert.equal(res.status, 401, `Expected 401 for unauthenticated ${method} ${endpoint}, got ${res.status}`);
      const cacheControl = res.headers.get('cache-control') || '';
      assert.match(cacheControl, /no-store/, `Expected Cache-Control: no-store on ${method} ${endpoint}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Approved public API endpoints stay accessible without user auth', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);

    const ready = await fetch(`${baseUrl}/ready`);
    assert.equal(ready.status, 200);

    const cf = await fetch(`${baseUrl}/api/aws/cloudformation.yaml`);
    assert.equal(cf.status, 200);
    const cfText = await cf.text();
    assert.match(cfText, /AWSTemplateFormatVersion/);

    const v1Root = await fetch(`${baseUrl}/api/v1`);
    assert.equal(v1Root.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
