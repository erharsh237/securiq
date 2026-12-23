import { Router, type Response } from 'express';
import { z } from 'zod';
import { recordAuditLog } from '../audit/auditLogger';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest } from '../middleware/auth';
import {
  SUPPORTED_WEBHOOK_EVENTS,
  generateWebhookSecret,
  isSafeWebhookUrl,
} from '../services/webhooks';

const router = Router();

const createWebhookSchema = z.object({
  url: z.string().url().max(300),
  events: z
    .array(z.enum(SUPPORTED_WEBHOOK_EVENTS))
    .min(1)
    .default(['finding.created', 'finding.resolved', 'scan.completed']),
});

function ensureScaleWebhooks(req: AuthenticatedRequest, res: Response): boolean {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if (!entitlements.webhooksEnabled) {
    res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Webhook integrations are available exclusively on the Scale plan ($399/mo).',
    });
    return false;
  }
  if (!req.auth!.hasActiveAccess && req.auth!.trialStatus === 'expired') {
    res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial has expired. Subscribe to manage webhooks.',
    });
    return false;
  }
  return true;
}

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleWebhooks(req, res)) return;
  const admin = getSupabaseAdmin();
  const [endpointsRes, deliveriesRes] = await Promise.all([
    admin
      .from('webhook_endpoints')
      .select('id, url, events, active, created_at')
      .eq('org_id', req.auth!.orgId)
      .order('created_at', { ascending: false }),
    admin
      .from('webhook_deliveries')
      .select('id, webhook_id, event_type, status_code, success, attempt, response_summary, created_at')
      .eq('org_id', req.auth!.orgId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (endpointsRes.error) {
    return res.status(500).json({ error: 'Failed to load webhooks.' });
  }
  return res.json({
    supportedEvents: SUPPORTED_WEBHOOK_EVENTS,
    endpoints: endpointsRes.data || [],
    deliveries: deliveriesRes.data || [],
  });
});

router.post('/', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleWebhooks(req, res)) return;
  const parsed = createWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid webhook payload.', details: parsed.error.flatten() });
  }
  if (!isSafeWebhookUrl(parsed.data.url)) {
    return res.status(400).json({ error: 'Webhook URL must be a public HTTPS endpoint.' });
  }

  const { rawSecret, secretHash } = generateWebhookSecret();
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('webhook_endpoints')
    .insert({
      org_id: req.auth!.orgId,
      url: parsed.data.url,
      secret_hash: secretHash,
      events: parsed.data.events,
      active: true,
    })
    .select('id, url, events, active, created_at')
    .single();

  if (error || !data) {
    return res.status(500).json({ error: 'Failed to create webhook endpoint.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'webhook.created',
    resourceType: 'webhook_endpoint',
    resourceId: data.id,
    metadata: { url: data.url, events: data.events },
  });

  return res.status(201).json({
    endpoint: data,
    signingSecret: rawSecret,
    warning: 'Save this signing secret now. It will not be shown again.',
  });
});

router.delete('/:id', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (!ensureScaleWebhooks(req, res)) return;
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('webhook_endpoints')
    .delete()
    .eq('id', req.params.id)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to delete webhook endpoint.' });
  }
  return res.json({ deleted: true, id: req.params.id });
});

export default router;
