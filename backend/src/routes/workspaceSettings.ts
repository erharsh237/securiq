import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { z } from 'zod';
import { recordAuditLog } from '../audit/auditLogger';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const generalSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only')
    .optional(),
  companyName: z.string().trim().max(120).optional(),
  companyWebsite: z.string().trim().max(200).optional(),
  industry: z.string().trim().max(80).optional(),
  companySize: z.string().trim().max(40).optional(),
  country: z.string().trim().max(80).optional(),
  timezone: z.string().trim().max(80).optional(),
  logoDataUrl: z
    .string()
    .max(200_000, 'Logo must be under 150KB')
    .refine(
      (v) => v === '' || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      'Logo must be a valid PNG, JPEG, or WebP image'
    )
    .optional(),
});

const inviteSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  role: z.enum(['admin', 'analyst', 'viewer']).default('viewer'),
});

const securityPolicySchema = z.object({
  mfaRequired: z.boolean().optional(),
  sessionTimeoutMinutes: z.number().int().min(15).max(1440).optional(),
});

const monitoringPrefsSchema = z.object({
  defaultRegions: z.array(z.string().trim().min(3).max(30)).min(1).max(20),
  enabledCategories: z.array(z.enum(['iam', 's3', 'ec2', 'rds', 'logging', 'encryption'])).min(1),
  minSeverity: z.enum(['critical', 'high', 'medium', 'low']),
  suppressedRules: z.array(z.string().trim().max(40)).max(50).default([]),
});

export function mapInviteRoleToDbRole(role: 'admin' | 'analyst' | 'viewer'): 'admin' | 'member' {
  return role === 'admin' ? 'admin' : 'member';
}

export function isOwnerOnlyAuthorized(role: string | undefined): boolean {
  return role === 'owner';
}

/**
 * GET /api/workspace/overview
 * Consolidated server-side Workspace Settings payload scoped strictly to req.auth.orgId.
 */
router.get('/overview', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const orgId = req.auth!.orgId;

  const orgSelectExtended =
    'id, name, slug, plan_tier, company_name, company_website, industry, company_size, country, timezone, logo_data_url, mfa_required, session_timeout_minutes, slack_webhook_url, trust_page_enabled, created_at';
  const orgSelectBase =
    'id, name, slug, plan_tier, company_name, company_website, industry, company_size, slack_webhook_url, trust_page_enabled, created_at';

  let orgRes = await admin.from('organizations').select(orgSelectExtended).eq('id', orgId).single();
  if (orgRes.error) {
    orgRes = (await admin.from('organizations').select(orgSelectBase).eq('id', orgId).single()) as typeof orgRes;
  }

  const [awsRes, invitesRes, monPrefsRes, auditRes, notifPrefsRes] = await Promise.all([
    admin
      .from('aws_accounts')
      .select('id, alias, aws_account_id, role_arn, status, monitoring_status, last_scanned_at, last_error, created_at')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false }),
    admin
      .from('workspace_invitations')
      .select('id, email, role, status, expires_at, created_at')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .limit(50),
    admin.from('workspace_monitoring_preferences').select('*').eq('org_id', orgId).maybeSingle(),
    admin
      .from('audit_logs')
      .select('id, actor_user_id, action, resource_type, resource_id, metadata, created_at')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .limit(30),
    admin.from('notification_preferences').select('*').eq('org_id', orgId).maybeSingle(),
  ]);

  const org = orgRes.data;
  if (!org) {
    return res.status(404).json({ error: 'Workspace not found.' });
  }

  const entitlements = getPlanEntitlements(req.auth!.planTier);

  return res.json({
    role: req.auth!.role,
    planTier: req.auth!.planTier,
    entitlements,
    general: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      companyName: org.company_name || '',
      companyWebsite: org.company_website || '',
      industry: org.industry || '',
      companySize: org.company_size || '',
      country: org.country || 'India',
      timezone: org.timezone || 'Asia/Kolkata',
      logoDataUrl: org.logo_data_url || '',
      createdAt: org.created_at,
    },
    securityPolicy: {
      mfaRequired: Boolean(org.mfa_required),
      sessionTimeoutMinutes: Number(org.session_timeout_minutes || 60),
      authProvider: 'Supabase Auth (Bearer JWT)',
    },
    awsAccounts: awsRes.data || [],
    invitations: invitesRes.data || [],
    integrations: [
      {
        id: 'slack',
        name: 'Slack Security Alerts',
        description: 'Send real-time finding & scan alerts to your Slack channel.',
        connected: Boolean(org.slack_webhook_url),
        requiresPlan: 'scale',
      },
      {
        id: 'email',
        name: 'Resend Email Alerts',
        description: 'Automated trial, digest, and critical security alert emails.',
        connected: Boolean(process.env.RESEND_API_KEY),
        requiresPlan: 'seed',
      },
      {
        id: 'github',
        name: 'Terraform PR Guard',
        description: 'Pre-deploy HCL security analysis for GitHub pull requests.',
        connected: Boolean(entitlements.githubPrAutomation),
        requiresPlan: 'scale',
      },
    ],
    notificationPreferences: notifPrefsRes.data || null,
    monitoringPreferences: monPrefsRes.data || {
      default_regions: ['us-east-1'],
      enabled_categories: ['iam', 's3', 'ec2', 'rds', 'logging'],
      min_severity: 'low',
      suppressed_rules: [],
    },
    auditLogs: auditRes.data || [],
    retention: {
      evidenceHistoryDays: entitlements.evidenceHistoryDays,
      planTier: req.auth!.planTier,
    },
  });
});

/**
 * PATCH /api/workspace/general
 * Updates General workspace metadata & validated logo (admin/owner only).
 */
router.patch('/general', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = generalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid general settings.' });
  }

  const admin = getSupabaseAdmin();
  if (parsed.data.slug) {
    const { data: clash } = await admin
      .from('organizations')
      .select('id')
      .eq('slug', parsed.data.slug)
      .neq('id', req.auth!.orgId)
      .maybeSingle();
    if (clash) {
      return res.status(409).json({ error: 'Workspace slug is already in use.' });
    }
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.slug !== undefined) updates.slug = parsed.data.slug;
  if (parsed.data.companyName !== undefined) updates.company_name = parsed.data.companyName;
  if (parsed.data.companyWebsite !== undefined) updates.company_website = parsed.data.companyWebsite || null;
  if (parsed.data.industry !== undefined) updates.industry = parsed.data.industry || null;
  if (parsed.data.companySize !== undefined) updates.company_size = parsed.data.companySize || null;
  if (parsed.data.country !== undefined) updates.country = parsed.data.country;
  if (parsed.data.timezone !== undefined) updates.timezone = parsed.data.timezone;
  if (parsed.data.logoDataUrl !== undefined) updates.logo_data_url = parsed.data.logoDataUrl || null;

  const { data, error } = await admin
    .from('organizations')
    .update(updates)
    .eq('id', req.auth!.orgId)
    .select('id, name, slug, company_name, company_website, industry, company_size, country, timezone, logo_data_url')
    .single();

  if (error || !data) {
    return res.status(500).json({ error: 'Failed to update workspace settings.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.general_updated',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: { fields: Object.keys(updates) },
  });

  return res.json({ general: data });
});

/**
 * POST /api/workspace/invitations
 * Creates a single-use SHA-256 hashed workspace invitation (admin/owner only).
 */
router.post('/invitations', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = inviteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid invitation payload.' });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('workspace_invitations')
    .insert({
      org_id: req.auth!.orgId,
      email: parsed.data.email.toLowerCase(),
      role: mapInviteRoleToDbRole(parsed.data.role),
      token_hash: tokenHash,
      status: 'pending',
      invited_by: req.auth!.userId,
      expires_at: expiresAt,
    })
    .select('id, email, role, status, expires_at, created_at')
    .single();

  if (error || !data) {
    return res.status(500).json({ error: 'Failed to create workspace invitation.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.member_invited',
    resourceType: 'workspace_invitation',
    resourceId: data.id,
    metadata: { email: data.email, role: parsed.data.role },
  });

  return res.status(201).json({
    invitation: data,
    inviteTokenOnce: rawToken,
  });
});

router.delete('/invitations/:id', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id || '');
  const admin = getSupabaseAdmin();

  const { error } = await admin
    .from('workspace_invitations')
    .update({ status: 'revoked' })
    .eq('id', id)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to revoke invitation.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.invitation_revoked',
    resourceType: 'workspace_invitation',
    resourceId: id,
  });

  return res.json({ ok: true });
});

router.post('/invitations/accept', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!token) {
    return res.status(400).json({ error: 'Invitation token is required.' });
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const admin = getSupabaseAdmin();

  const { data: invite } = await admin
    .from('workspace_invitations')
    .select('*')
    .eq('token_hash', tokenHash)
    .eq('status', 'pending')
    .maybeSingle();

  if (!invite) {
    return res.status(404).json({ error: 'Invitation not found or already used.' });
  }
  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    await admin.from('workspace_invitations').update({ status: 'expired' }).eq('id', invite.id);
    return res.status(410).json({ error: 'Invitation has expired.' });
  }
  if (invite.email.toLowerCase() !== (req.auth!.email || '').toLowerCase()) {
    return res.status(403).json({ error: 'This invitation was issued for a different email address.' });
  }

  await admin.from('organization_members').upsert(
    {
      org_id: invite.org_id,
      user_id: req.auth!.userId,
      role: invite.role,
    },
    { onConflict: 'org_id,user_id' }
  );

  await admin
    .from('workspace_invitations')
    .update({ status: 'accepted', accepted_at: new Date().toISOString() })
    .eq('id', invite.id);

  await recordAuditLog({
    orgId: invite.org_id,
    actorUserId: req.auth!.userId,
    action: 'workspace.invitation_accepted',
    resourceType: 'workspace_invitation',
    resourceId: invite.id,
  });

  return res.json({ ok: true, orgId: invite.org_id, role: invite.role });
});

router.patch('/security', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = securityPolicySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid security policy.' });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.mfaRequired !== undefined) updates.mfa_required = parsed.data.mfaRequired;
  if (parsed.data.sessionTimeoutMinutes !== undefined) {
    updates.session_timeout_minutes = parsed.data.sessionTimeoutMinutes;
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin.from('organizations').update(updates).eq('id', req.auth!.orgId);
  if (error) {
    return res.status(500).json({ error: 'Failed to update security policy.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.security_policy_updated',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: updates,
  });

  return res.json({ ok: true });
});

router.put('/monitoring-preferences', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = monitoringPrefsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid monitoring preferences.' });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('workspace_monitoring_preferences')
    .upsert({
      org_id: req.auth!.orgId,
      default_regions: parsed.data.defaultRegions,
      enabled_categories: parsed.data.enabledCategories,
      min_severity: parsed.data.minSeverity,
      suppressed_rules: parsed.data.suppressedRules,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    return res.status(500).json({ error: 'Failed to save monitoring preferences.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.monitoring_preferences_updated',
    resourceType: 'workspace_monitoring_preferences',
    resourceId: req.auth!.orgId,
    metadata: { minSeverity: parsed.data.minSeverity, suppressedCount: parsed.data.suppressedRules.length },
  });

  return res.json({ monitoringPreferences: data });
});

router.get('/audit-logs', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const actionFilter = typeof req.query.action === 'string' ? req.query.action.trim() : '';
  const resourceFilter = typeof req.query.resourceType === 'string' ? req.query.resourceType.trim() : '';
  const limit = Math.min(100, Math.max(10, Number(req.query.limit || 30)));

  const admin = getSupabaseAdmin();
  let query = admin
    .from('audit_logs')
    .select('id, actor_user_id, action, resource_type, resource_id, metadata, created_at')
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (actionFilter) query = query.ilike('action', `%${actionFilter}%`);
  if (resourceFilter) query = query.eq('resource_type', resourceFilter);

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: 'Failed to load audit logs.' });
  }

  return res.json({ auditLogs: data || [] });
});

router.get('/export', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const orgId = req.auth!.orgId;

  const [orgRes, awsRes, scanRes, findingsRes, auditRes] = await Promise.all([
    admin.from('organizations').select('id, name, slug, plan_tier, created_at').eq('id', orgId).single(),
    admin.from('aws_accounts').select('id, alias, aws_account_id, status, created_at').eq('org_id', orgId),
    admin.from('scan_runs').select('id, trigger_type, status, score, started_at, completed_at').eq('org_id', orgId).limit(200),
    admin.from('findings').select('id, rule_id, title, severity, status, resource_arn, created_at').eq('org_id', orgId).limit(500),
    admin.from('audit_logs').select('id, action, resource_type, created_at').eq('org_id', orgId).limit(200),
  ]);

  await recordAuditLog({
    orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.data_exported',
    resourceType: 'organization',
    resourceId: orgId,
  });

  return res.json({
    exportedAt: new Date().toISOString(),
    workspace: orgRes.data,
    awsAccounts: awsRes.data || [],
    scanRuns: scanRes.data || [],
    findings: findingsRes.data || [],
    auditLogs: auditRes.data || [],
  });
});

router.post('/transfer-ownership', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isOwnerOnlyAuthorized(req.auth!.role)) {
    return res.status(403).json({ error: 'Only the workspace Owner can transfer ownership.' });
  }
  const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
  if (!targetUserId || targetUserId === req.auth!.userId) {
    return res.status(400).json({ error: 'Select another active workspace member.' });
  }

  const admin = getSupabaseAdmin();
  const { data: targetMember } = await admin
    .from('organization_members')
    .select('id, user_id')
    .eq('org_id', req.auth!.orgId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (!targetMember) {
    return res.status(404).json({ error: 'Target member not found in this workspace.' });
  }

  await admin
    .from('organization_members')
    .update({ role: 'owner' })
    .eq('org_id', req.auth!.orgId)
    .eq('user_id', targetUserId);

  await admin
    .from('organization_members')
    .update({ role: 'admin' })
    .eq('org_id', req.auth!.orgId)
    .eq('user_id', req.auth!.userId);

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'workspace.ownership_transferred',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: { newOwnerUserId: targetUserId },
  });

  return res.json({ ok: true, newOwnerUserId: targetUserId });
});

router.delete('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isOwnerOnlyAuthorized(req.auth!.role)) {
    return res.status(403).json({ error: 'Only the workspace Owner can delete the workspace.' });
  }

  const confirmName = typeof req.body?.confirmName === 'string' ? req.body.confirmName.trim() : '';
  if (!confirmName || confirmName !== req.auth!.orgName) {
    return res.status(400).json({ error: 'Workspace name confirmation does not match.' });
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin.from('organizations').delete().eq('id', req.auth!.orgId);
  if (error) {
    return res.status(500).json({ error: 'Failed to delete workspace.' });
  }

  return res.json({ deleted: true, orgId: req.auth!.orgId });
});

export default router;
