import { Router, type Response } from 'express';
import { z } from 'zod';
import { recordAuditLog } from '../audit/auditLogger';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest } from '../middleware/auth';
import { createApiKey } from '../services/apiKeys';

const router = Router();

const createKeySchema = z.object({
  name: z.string().trim().min(2).max(60),
});

function ensureScaleApiAccess(req: AuthenticatedRequest, res: Response): boolean {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if (!entitlements.apiAccess) {
    res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'API key management is available exclusively on the Scale plan ($399/mo).',
    });
    return false;
  }
  if (!req.auth!.hasActiveAccess && req.auth!.trialStatus === 'expired') {
    res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial has expired. Subscribe to manage API keys.',
    });
    return false;
  }
  return true;
}

/**
 * GET /api/api-keys
 * Lists active and revoked API key metadata (never returns hashes or raw keys).
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleApiAccess(req, res)) return;
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('api_keys')
    .select('id, name, key_prefix, last_used_at, revoked_at, created_at')
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: 'Failed to load API keys.' });
  }
  return res.json({ apiKeys: data || [] });
});

/**
 * POST /api/api-keys
 * Creates a new SHA-256 hashed API key. Raw key is returned ONCE.
 */
router.post('/', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleApiAccess(req, res)) return;
  const parsed = createKeySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'API key name must be 2–60 characters.' });
  }

  try {
    const created = await createApiKey({
      orgId: req.auth!.orgId,
      name: parsed.data.name,
      createdBy: req.auth!.userId,
    });
    await recordAuditLog({
      orgId: req.auth!.orgId,
      actorUserId: req.auth!.userId,
      action: 'api_key.created',
      resourceType: 'api_key',
      resourceId: created.id,
      metadata: { name: created.name, prefix: created.keyPrefix },
    });
    return res.status(201).json({
      apiKey: created,
      warning: 'Copy this API key now. For security, it will not be shown again.',
    });
  } catch {
    return res.status(500).json({ error: 'Failed to create API key.' });
  }
});

/**
 * DELETE /api/api-keys/:id
 * Revokes an API key scoped to the authenticated organization.
 */
router.delete('/:id', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleApiAccess(req, res)) return;
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to revoke API key.' });
  }
  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'api_key.revoked',
    resourceType: 'api_key',
    resourceId: String(req.params.id),
  });
  return res.json({ revoked: true, id: req.params.id });
});

/**
 * POST /api/api-keys/:id/rotate
 * Revokes the old key and issues a new one with the same name.
 */
router.post('/:id/rotate', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleApiAccess(req, res)) return;
  const admin = getSupabaseAdmin();
  const { data: existing, error: fetchErr } = await admin
    .from('api_keys')
    .select('id, name')
    .eq('id', req.params.id)
    .eq('org_id', req.auth!.orgId)
    .single();

  if (fetchErr || !existing) {
    return res.status(404).json({ error: 'API key not found.' });
  }

  await admin
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', existing.id)
    .eq('org_id', req.auth!.orgId);

  const created = await createApiKey({
    orgId: req.auth!.orgId,
    name: existing.name,
    createdBy: req.auth!.userId,
  });

  return res.status(201).json({
    rotatedFrom: existing.id,
    apiKey: created,
    warning: 'Copy your rotated API key now. It will not be shown again.',
  });
});

export default router;
