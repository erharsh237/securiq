import { Router, type NextFunction, type Request, type Response } from 'express';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase';
import { computeEffectiveTrialState } from '../middleware/auth';
import { createRateLimiter } from '../middleware/security';
import { verifyApiKey } from '../services/apiKeys';
import { calculateSecuriqScore } from '../services/scoring';
import type { RuleId } from '../models/Finding';

interface ApiKeyRequest extends Request {
  apiAuth?: {
    keyId: string;
    orgId: string;
    orgName: string;
    scopes: string[];
  };
}

const router = Router();

const v1RateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  keyPrefix: 'v1api',
  keyGenerator: (req) => {
    const keyHeader = typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'].slice(0, 14) : '';
    const apiReq = req as ApiKeyRequest;
    return apiReq.apiAuth?.keyId || keyHeader || 'anon';
  },
});

function requireScope(scope: string) {
  return (req: ApiKeyRequest, res: Response, next: NextFunction) => {
    const scopes = req.apiAuth?.scopes || [];
    if (!scopes.includes(scope) && !scopes.includes('*')) {
      return res.status(403).json({
        code: 'INSUFFICIENT_SCOPE',
        error: `API key is missing required scope: ${scope}`,
      });
    }
    return next();
  };
}

/**
 * GET /api/v1
 * Public sanitized API discovery summary for Scale developers (no secrets).
 */
router.get('/', (_req: Request, res: Response) => {
  return res.json({
    name: 'Securiq REST API',
    version: 'v1',
    planRequired: 'scale',
    authentication: 'Header X-API-Key: sq_live_... or Authorization: Bearer sq_live_...',
    rateLimit: '60 requests / minute',
    endpoints: [
      'GET /api/v1/accounts',
      'GET /api/v1/findings',
      'GET /api/v1/scans',
      'GET /api/v1/events',
      'GET /api/v1/score',
    ],
    webhookEvents: [
      'finding.created',
      'finding.updated',
      'finding.resolved',
      'scan.completed',
      'scan.failed',
      'monitoring.interrupted',
    ],
    webhookSignatureHeader: 'X-Securiq-Signature (HMAC-SHA256 t=<unix>,v1=<hex>)',
  });
});

router.use(v1RateLimiter);

/**
 * Authenticates REST API v1 requests using `X-API-Key: sq_live_...` or `Authorization: Bearer sq_live_...`.
 * Enforces Scale entitlement + active trial/subscription + workspace isolation.
 */
async function requireScaleApiKey(req: ApiKeyRequest, res: Response, next: NextFunction) {
  const headerKey = typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'].trim() : '';
  const bearer = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const rawKey = headerKey || (bearer.startsWith('Bearer sq_live_') ? bearer.slice(7).trim() : '');

  if (!rawKey) {
    return res.status(401).json({ error: 'Missing API key. Pass X-API-Key: sq_live_...' });
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({ error: 'Service database is not configured.' });
  }

  const verified = await verifyApiKey(rawKey);
  if (!verified) {
    return res.status(401).json({ error: 'Invalid or revoked API key.' });
  }

  if (verified.planTier !== 'scale') {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Securiq REST API requires an active Scale plan ($399/mo).',
    });
  }

  const trialState = computeEffectiveTrialState({
    trial_ends_at: verified.trialEndsAt,
    trial_status: verified.trialStatus,
    subscription_status: verified.subscriptionStatus,
  });

  if (!trialState.hasActiveAccess) {
    return res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial or subscription has expired. Renew to continue API access.',
    });
  }

  req.apiAuth = {
    keyId: verified.keyId,
    orgId: verified.orgId,
    orgName: verified.orgName,
    scopes: verified.scopes,
  };
  return next();
}

router.use(requireScaleApiKey);

router.get('/accounts', requireScope('accounts:read'), async (req: ApiKeyRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('aws_accounts')
    .select('id, aws_account_id, alias, status, monitoring_status, last_scanned_at, last_reconciliation_at')
    .eq('org_id', req.apiAuth!.orgId)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: 'Failed to load AWS accounts.' });
  return res.json({ data: data || [] });
});

router.get('/findings', requireScope('findings:read'), async (req: ApiKeyRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const { data: accounts } = await admin
    .from('aws_accounts')
    .select('id')
    .eq('org_id', req.apiAuth!.orgId);

  const accountIds = (accounts || []).map((a) => a.id);
  if (accountIds.length === 0) return res.json({ data: [] });

  let query = admin
    .from('findings')
    .select('id, aws_account_id, rule_id, resource_arn, region, status, resolved_at, updated_at')
    .in('aws_account_id', accountIds)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (typeof req.query.status === 'string' && ['FAIL', 'PASS', 'SUPPRESSED'].includes(req.query.status)) {
    query = query.eq('status', req.query.status);
  }

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: 'Failed to load findings.' });
  return res.json({ data: data || [] });
});

router.get('/scans', requireScope('scans:read'), async (req: ApiKeyRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
  const { data: accounts } = await admin
    .from('aws_accounts')
    .select('id')
    .eq('org_id', req.apiAuth!.orgId);

  const accountIds = (accounts || []).map((a) => a.id);
  if (accountIds.length === 0) return res.json({ data: [] });

  const { data, error } = await admin
    .from('scan_runs')
    .select('id, aws_account_id, trigger_type, status, securiq_score, error_message, started_at, completed_at')
    .in('aws_account_id', accountIds)
    .order('started_at', { ascending: false })
    .limit(limit);

  if (error) return res.status(500).json({ error: 'Failed to load scan runs.' });
  return res.json({ data: data || [] });
});

router.get('/events', requireScope('events:read'), async (req: ApiKeyRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const { data, error } = await admin
    .from('security_events')
    .select('id, aws_account_id, event_type, severity, payload, created_at')
    .eq('org_id', req.apiAuth!.orgId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return res.status(500).json({ error: 'Failed to load security events.' });
  return res.json({ data: data || [] });
});

router.get('/score', requireScope('findings:read'), async (req: ApiKeyRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data: accounts } = await admin
    .from('aws_accounts')
    .select('id')
    .eq('org_id', req.apiAuth!.orgId);

  const accountIds = (accounts || []).map((a) => a.id);
  if (accountIds.length === 0) {
    return res.json({ score: null, breakdown: null, connectedAccounts: 0 });
  }

  const { data: findings } = await admin
    .from('findings')
    .select('rule_id, status')
    .in('aws_account_id', accountIds);

  const breakdown = calculateSecuriqScore(
    (findings || []).map((r) => ({
      ruleId: r.rule_id as RuleId,
      status: r.status as 'FAIL' | 'PASS' | 'SUPPRESSED',
    }))
  );

  return res.json({
    score: breakdown.score,
    breakdown,
    connectedAccounts: accountIds.length,
  });
});

export default router;
