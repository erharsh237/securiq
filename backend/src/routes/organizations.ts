import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin, isSupabaseConfigured, verifySupabaseJwt } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

async function getVerifiedUser(req: Request, res: Response) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return null;
  }
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Supabase PostgreSQL and Auth are not configured.',
    });
    return null;
  }
  const user = await verifySupabaseJwt(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return null;
  }
  return user;
}

/**
 * GET /api/organizations
 * Returns organizations the authenticated user belongs to.
 */
router.get('/', async (req: Request, res: Response) => {
  const user = await getVerifiedUser(req, res);
  if (!user) return;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('organization_members')
    .select('role, organizations(id, name, slug, plan_tier, created_at)')
    .eq('user_id', user.id);

  if (error) {
    return res.status(500).json({ error: 'Failed to load organizations.' });
  }

  return res.json({ organizations: data || [] });
});

/**
 * POST /api/organizations
 * Creates a new organization and assigns the authenticated user as 'owner'.
 */
router.post('/', async (req: Request, res: Response) => {
  const user = await getVerifiedUser(req, res);
  if (!user) return;

  const parsed = createOrgSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid organization name.', details: parsed.error.flatten() });
  }

  const slugBase = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
  const slug = `${slugBase || 'org'}-${Math.random().toString(36).slice(2, 7)}`;

  const admin = getSupabaseAdmin();
  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({ name: parsed.data.name, slug, plan_tier: 'free' })
    .select('id, name, slug, plan_tier, created_at')
    .single();

  if (orgError || !org) {
    return res.status(500).json({ error: 'Failed to create organization.' });
  }

  const { error: memberError } = await admin
    .from('organization_members')
    .insert({ org_id: org.id, user_id: user.id, role: 'owner' });

  if (memberError) {
    return res.status(500).json({ error: 'Failed to assign organization ownership.' });
  }

  return res.status(201).json({ organization: org });
});

/**
 * GET /api/organizations/settings
 * Returns organization plan, entitlements, Slack configuration status, and Trust Center status.
 */
router.get('/settings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data: org, error } = await admin
    .from('organizations')
    .select('id, name, slug, plan_tier, slack_webhook_url, trust_page_enabled')
    .eq('id', req.auth!.orgId)
    .single();

  if (error || !org) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  return res.json({
    id: org.id,
    name: org.name,
    slug: org.slug,
    planTier: org.plan_tier,
    slackConfigured: Boolean(org.slack_webhook_url),
    trustPageEnabled: Boolean(org.trust_page_enabled),
    entitlements: getPlanEntitlements(org.plan_tier),
  });
});

/**
 * PATCH /api/organizations/settings
 * Updates Slack webhook (Seed+) or Trust Center publish toggle (Scale) with server-side entitlement checks.
 */
router.patch('/settings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  const updates: Record<string, unknown> = {};

  if (typeof req.body?.slackWebhookUrl === 'string') {
    if (!entitlements.slackAlerts) {
      return res.status(403).json({
        code: 'PLAN_LIMIT_REACHED',
        error: 'Upgrade to Seed ($149/mo) to configure Slack regression alerts.',
      });
    }
    const url = req.body.slackWebhookUrl.trim();
    if (url && !url.startsWith('https://hooks.slack.com/')) {
      return res.status(400).json({ error: 'Slack webhook must start with https://hooks.slack.com/' });
    }
    updates.slack_webhook_url = url || null;
  }

  if (typeof req.body?.trustPageEnabled === 'boolean') {
    if (!entitlements.hostedTrustCenter) {
      return res.status(403).json({
        code: 'PLAN_LIMIT_REACHED',
        error: 'Upgrade to Scale ($399/mo) to publish a hosted Trust Center page.',
      });
    }
    updates.trust_page_enabled = req.body.trustPageEnabled;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid settings updates provided.' });
  }

  const admin = getSupabaseAdmin();
  const { data: updated, error } = await admin
    .from('organizations')
    .update(updates)
    .eq('id', req.auth!.orgId)
    .select('id, name, slug, plan_tier, slack_webhook_url, trust_page_enabled')
    .single();

  if (error || !updated) {
    return res.status(500).json({ error: 'Failed to update organization settings.' });
  }

  return res.json({
    id: updated.id,
    name: updated.name,
    slug: updated.slug,
    planTier: updated.plan_tier,
    slackConfigured: Boolean(updated.slack_webhook_url),
    trustPageEnabled: Boolean(updated.trust_page_enabled),
  });
});

/**
 * POST /api/organizations/slack-test
 * Sends a test notification to the configured Slack webhook (Seed+ only).
 */
router.post('/slack-test', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if (!entitlements.slackAlerts) {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Upgrade to Seed ($149/mo) to test Slack alerts.',
    });
  }

  const admin = getSupabaseAdmin();
  const { data: org } = await admin
    .from('organizations')
    .select('name, slack_webhook_url')
    .eq('id', req.auth!.orgId)
    .single();

  if (!org?.slack_webhook_url) {
    return res.status(400).json({ error: 'Configure a Slack webhook URL first.' });
  }

  const resp = await fetch(org.slack_webhook_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `Securiq test alert for *${org.name}*: Slack CRITICAL regression alerts are connected.`,
    }),
  });

  if (!resp.ok) {
    return res.status(502).json({ error: 'Slack webhook returned an error.' });
  }

  return res.json({ sent: true });
});

export default router;
