import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authorizeFeature, getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin, isSupabaseConfigured, verifySupabaseJwt } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(80),
  planTier: z.enum(['seed', 'scale']).default('seed'),
  companyName: z.string().trim().max(120).optional(),
  companyWebsite: z.string().trim().max(200).optional(),
  industry: z.string().trim().max(80).optional(),
  companySize: z.string().trim().max(40).optional(),
});

const onboardingUpdateSchema = z.object({
  onboardingStep: z.number().int().min(1).max(4).optional(),
  completed: z.boolean().optional(),
});

const startTrialSchema = z.object({
  planTier: z.enum(['seed', 'scale']),
});

const notificationPrefsSchema = z.object({
  email_enabled: z.boolean().optional(),
  slack_enabled: z.boolean().optional(),
  in_app_enabled: z.boolean().optional(),
  critical_alerts: z.boolean().optional(),
  high_alerts: z.boolean().optional(),
  resolved_alerts: z.boolean().optional(),
  regression_alerts: z.boolean().optional(),
  scan_failed_alerts: z.boolean().optional(),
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

  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const admin = getSupabaseAdmin();
  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({
      name: parsed.data.name,
      slug,
      plan_tier: parsed.data.planTier,
      company_name: parsed.data.companyName || parsed.data.name,
      company_website: parsed.data.companyWebsite || null,
      industry: parsed.data.industry || null,
      company_size: parsed.data.companySize || null,
      onboarding_step: 3,
      trial_started_at: now.toISOString(),
      trial_ends_at: trialEndsAt.toISOString(),
      trial_status: 'active',
      subscription_status: 'trialing',
    })
    .select('id, name, slug, plan_tier, onboarding_step, onboarding_completed_at, trial_started_at, trial_ends_at, trial_status, subscription_status, created_at')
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
    .select(
      'id, name, slug, plan_tier, slack_webhook_url, trust_page_enabled, trust_directory_listed, trial_started_at, trial_ends_at, trial_status, subscription_status'
    )
    .eq('id', req.auth!.orgId)
    .single();

  if (error || !org) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  return res.json({
    id: org.id,
    name: org.name,
    slug: org.slug,
    planTier: req.auth!.planTier,
    slackConfigured: Boolean(org.slack_webhook_url),
    trustPageEnabled: Boolean(org.trust_page_enabled),
    trustDirectoryListed: Boolean(org.trust_directory_listed),
    trialStartedAt: req.auth!.trialStartedAt,
    trialEndsAt: req.auth!.trialEndsAt,
    trialStatus: req.auth!.trialStatus,
    subscriptionStatus: req.auth!.subscriptionStatus,
    hasActiveAccess: req.auth!.hasActiveAccess,
    entitlements: getPlanEntitlements(req.auth!.planTier),
  });
});

/**
 * PATCH /api/organizations/settings
 * Updates Slack webhook (Seed+) or Trust Center publish toggle (Scale) with server-side entitlement checks.
 */
router.patch('/settings', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  const updates: Record<string, unknown> = {};

  if (typeof req.body?.slackWebhookUrl === 'string') {
    if (!entitlements.slackAlerts) {
      return res.status(403).json({
        code: 'PLAN_LIMIT_REACHED',
        error: 'Upgrade to Scale ($399/mo) to configure Slack security notifications.',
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
    if (!req.body.trustPageEnabled) {
      updates.trust_directory_listed = false;
    }
  }

  if (typeof req.body?.trustDirectoryListed === 'boolean') {
    if (!entitlements.hostedTrustCenter) {
      return res.status(403).json({
        code: 'PLAN_LIMIT_REACHED',
        error: 'Upgrade to Scale ($399/mo) to list in the public Trust Directory.',
      });
    }
    updates.trust_directory_listed = req.body.trustDirectoryListed;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid settings updates provided.' });
  }

  const admin = getSupabaseAdmin();
  const { data: updated, error } = await admin
    .from('organizations')
    .update(updates)
    .eq('id', req.auth!.orgId)
    .select('id, name, slug, plan_tier, slack_webhook_url, trust_page_enabled, trust_directory_listed')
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
    trustDirectoryListed: Boolean(updated.trust_directory_listed),
  });
});

/**
 * POST /api/organizations/slack-test
 * Sends a test notification to the configured Slack webhook (Seed+ only).
 */
router.post('/slack-test', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const decision = authorizeFeature(req.auth!, 'slackAlerts');
  if (!decision.allowed) {
    return res.status(decision.status).json({
      code: decision.code,
      error: decision.error,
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
    signal: AbortSignal.timeout(6000),
    body: JSON.stringify({
      text: `Securiq test alert for *${org.name}*: Slack CRITICAL regression alerts are connected.`,
    }),
  });

  if (!resp.ok) {
    return res.status(502).json({ error: 'Slack webhook returned an error.' });
  }

  return res.json({ sent: true });
});

/**
 * POST /api/organizations/start-trial
 * Starts a 7-day free trial for Seed or Scale (server-computed timestamps).
 */
router.post('/start-trial', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = startTrialSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Select either seed or scale plan.' });
  }
  const admin = getSupabaseAdmin();
  const { data: currentOrg } = await admin
    .from('organizations')
    .select('trial_started_at, trial_status, subscription_status')
    .eq('id', req.auth!.orgId)
    .single();

  if (
    currentOrg?.trial_started_at ||
    ['active', 'expiring_soon', 'expired', 'converted', 'cancelled'].includes(
      String(currentOrg?.trial_status || '')
    ) ||
    currentOrg?.subscription_status === 'active'
  ) {
    return res.status(403).json({
      code: 'TRIAL_ALREADY_USED',
      error: 'A trial has already been used for this organization. Subscribe to change or reactivate your plan.',
    });
  }

  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const { error } = await admin
    .from('organizations')
    .update({
      plan_tier: parsed.data.planTier,
      trial_started_at: now.toISOString(),
      trial_ends_at: trialEndsAt.toISOString(),
      trial_status: 'active',
      subscription_status: 'trialing',
      updated_at: now.toISOString(),
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to activate 7-day trial.' });
  }

  return res.json({
    planTier: parsed.data.planTier,
    trialStartedAt: now.toISOString(),
    trialEndsAt: trialEndsAt.toISOString(),
    trialStatus: 'active',
    subscriptionStatus: 'trialing',
  });
});

export function evaluateTrialPlanSwitch(
  currentOrg: {
    plan_tier?: string | null;
    trial_started_at?: string | null;
    trial_ends_at?: string | null;
    trial_status?: string | null;
    subscription_status?: string | null;
  } | null,
  targetPlanTier: 'seed' | 'scale',
  now: Date = new Date()
):
  | { allowed: true; planTier: 'seed' | 'scale'; trialEndsAt: string; trialStartedAt: string | null }
  | { allowed: false; status: number; code: string; error: string } {
  if (!currentOrg || currentOrg.subscription_status !== 'trialing' || !currentOrg.trial_ends_at) {
    return {
      allowed: false,
      status: 403,
      code: 'TRIAL_NOT_ACTIVE',
      error: 'No active free trial found. Subscribe to change your plan.',
    };
  }

  const endsAtMs = new Date(currentOrg.trial_ends_at).getTime();
  if (!Number.isFinite(endsAtMs) || endsAtMs <= now.getTime() || currentOrg.trial_status === 'expired') {
    return {
      allowed: false,
      status: 403,
      code: 'TRIAL_EXPIRED',
      error: 'Your free trial has expired. Subscribe to continue.',
    };
  }

  return {
    allowed: true,
    planTier: targetPlanTier,
    trialEndsAt: currentOrg.trial_ends_at,
    trialStartedAt: currentOrg.trial_started_at || null,
  };
}

/**
 * POST /api/organizations/switch-trial-plan
 * Upgrades or downgrades plan_tier during an active trial WITHOUT resetting trial_started_at or trial_ends_at.
 */
router.post('/switch-trial-plan', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = startTrialSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Select either seed or scale plan.' });
  }

  const admin = getSupabaseAdmin();
  const { data: currentOrg } = await admin
    .from('organizations')
    .select('plan_tier, trial_started_at, trial_ends_at, trial_status, subscription_status')
    .eq('id', req.auth!.orgId)
    .single();

  const decision = evaluateTrialPlanSwitch(currentOrg, parsed.data.planTier);
  if (!decision.allowed) {
    return res.status(decision.status).json({
      code: decision.code,
      error: decision.error,
    });
  }

  const now = new Date();
  const { error } = await admin
    .from('organizations')
    .update({
      plan_tier: decision.planTier,
      updated_at: now.toISOString(),
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to switch trial plan.' });
  }

  return res.json({
    planTier: decision.planTier,
    trialStartedAt: decision.trialStartedAt,
    trialEndsAt: decision.trialEndsAt,
    subscriptionStatus: 'trialing',
  });
});

/**
 * GET /api/organizations/notifications
 * Returns in-app notifications & preferences for the organization.
 */
router.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const [notifsRes, prefsRes] = await Promise.all([
    admin
      .from('notifications')
      .select('id, channel, event_type, title, body, read_at, delivery_status, created_at')
      .eq('org_id', req.auth!.orgId)
      .order('created_at', { ascending: false })
      .limit(50),
    admin
      .from('notification_preferences')
      .select('*')
      .eq('org_id', req.auth!.orgId)
      .maybeSingle(),
  ]);

  return res.json({
    notifications: notifsRes.data || [],
    preferences: prefsRes.data || {
      org_id: req.auth!.orgId,
      email_enabled: req.auth!.planTier === 'scale',
      slack_enabled: false,
      in_app_enabled: true,
      critical_alerts: true,
      high_alerts: true,
      resolved_alerts: true,
      regression_alerts: true,
      scan_failed_alerts: true,
    },
  });
});

/**
 * PUT /api/organizations/notification-preferences
 * Updates notification preferences (email & slack alerts require Scale).
 */
router.put('/notification-preferences', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = notificationPrefsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid notification preferences payload.' });
  }
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if ((parsed.data.email_enabled || parsed.data.slack_enabled) && !entitlements.emailSecurityAlerts) {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Automated email and Slack security alerts require the Scale plan ($399/mo).',
    });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('notification_preferences')
    .upsert({
      org_id: req.auth!.orgId,
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    return res.status(500).json({ error: 'Failed to save notification preferences.' });
  }
  return res.json({ preferences: data });
});

/**
 * GET /api/organizations/members
 * Lists authorized members of the current organization (no cross-tenant leakage).
 */
router.get('/members', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data: rows, error } = await admin
    .from('organization_members')
    .select('id, user_id, role, created_at')
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: true });

  if (error) {
    return res.status(500).json({ error: 'Failed to load organization members.' });
  }

  const enriched = await Promise.all(
    (rows || []).map(async (row) => {
      const { data: uData } = await admin.auth.admin.getUserById(row.user_id).catch(() => ({ data: null }));
      const u = uData?.user;
      const meta = (u?.user_metadata || {}) as Record<string, unknown>;
      const fullName = [meta.first_name, meta.last_name].filter(Boolean).join(' ').trim() || String(meta.full_name || '');
      return {
        id: row.id,
        userId: row.user_id,
        email: u?.email || 'unknown',
        fullName: fullName || null,
        role: row.role,
        joinedAt: row.created_at,
        isCurrentUser: row.user_id === req.auth!.userId,
      };
    })
  );

  return res.json({ members: enriched });
});

/**
 * PATCH /api/organizations/members/:userId
 * Updates a member's role (owner/admin only; cannot demote sole owner).
 */
router.patch('/members/:userId', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.userId || '').trim();
  const nextRole = req.body?.role;
  if (!['admin', 'member'].includes(nextRole)) {
    return res.status(400).json({ error: 'Role must be admin or member.' });
  }

  const admin = getSupabaseAdmin();
  const { data: targetRow } = await admin
    .from('organization_members')
    .select('id, role')
    .eq('org_id', req.auth!.orgId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (!targetRow) {
    return res.status(404).json({ error: 'Member not found in this organization.' });
  }
  if (targetRow.role === 'owner') {
    return res.status(403).json({ error: 'Cannot change the role of the organization owner.' });
  }

  const { error } = await admin
    .from('organization_members')
    .update({ role: nextRole })
    .eq('id', targetRow.id)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to update member role.' });
  }

  return res.json({ updated: true, userId: targetUserId, role: nextRole });
});

/**
 * DELETE /api/organizations/members/:userId
 * Removes a member from the organization (owner/admin only; cannot remove owner).
 */
router.delete('/members/:userId', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.userId || '').trim();
  const admin = getSupabaseAdmin();
  const { data: targetRow } = await admin
    .from('organization_members')
    .select('id, role')
    .eq('org_id', req.auth!.orgId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (!targetRow) {
    return res.status(404).json({ error: 'Member not found in this organization.' });
  }
  if (targetRow.role === 'owner') {
    return res.status(403).json({ error: 'Cannot remove the organization owner.' });
  }

  const { error } = await admin
    .from('organization_members')
    .delete()
    .eq('id', targetRow.id)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to remove organization member.' });
  }

  return res.json({ removed: true, userId: targetUserId });
});

/**
 * PATCH /api/organizations/onboarding
 * Persists onboarding progress and marks onboarding complete once finished.
 */
router.patch('/onboarding', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = onboardingUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid onboarding update payload.' });
  }
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof parsed.data.onboardingStep === 'number') {
    updates.onboarding_step = parsed.data.onboardingStep;
  }
  if (parsed.data.completed) {
    updates.onboarding_step = 4;
    updates.onboarding_completed_at = new Date().toISOString();
  }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('organizations')
    .update(updates)
    .eq('id', req.auth!.orgId)
    .select('id, onboarding_step, onboarding_completed_at')
    .single();

  if (error || !data) {
    return res.status(500).json({ error: 'Failed to save onboarding progress.' });
  }
  return res.json({ onboarding: data });
});

export default router;
