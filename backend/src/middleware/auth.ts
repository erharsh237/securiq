import type { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin, isSupabaseConfigured, verifySupabaseJwt } from '../config/supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type PlanTier = 'seed' | 'scale';
export type TrialStatus = 'not_started' | 'active' | 'expiring_soon' | 'expired' | 'converted' | 'cancelled';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'cancelled' | 'expired';
export type OrgRole = 'owner' | 'admin' | 'member';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    email: string;
    orgId: string;
    orgName: string;
    planTier: PlanTier;
    role: OrgRole;
    trialStartedAt: string | null;
    trialEndsAt: string | null;
    trialStatus: TrialStatus;
    subscriptionStatus: SubscriptionStatus;
    hasActiveAccess: boolean;
  };
}

export function normalizePlanTier(raw: unknown): PlanTier {
  return raw === 'scale' ? 'scale' : 'seed';
}

export function computeEffectiveTrialState(org: {
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  trial_status?: string | null;
  subscription_status?: string | null;
}): {
  trialStatus: TrialStatus;
  subscriptionStatus: SubscriptionStatus;
  hasActiveAccess: boolean;
} {
  const subStatus = (org.subscription_status || 'trialing') as SubscriptionStatus;
  const rawTrial = (org.trial_status || 'not_started') as TrialStatus;

  if (subStatus === 'active' || rawTrial === 'converted') {
    return { trialStatus: 'converted', subscriptionStatus: 'active', hasActiveAccess: true };
  }
  if (subStatus === 'cancelled' || rawTrial === 'cancelled') {
    return { trialStatus: 'cancelled', subscriptionStatus: 'cancelled', hasActiveAccess: false };
  }
  if (org.trial_ends_at) {
    const endsMs = new Date(org.trial_ends_at).getTime();
    const nowMs = Date.now();
    if (endsMs <= nowMs) {
      return { trialStatus: 'expired', subscriptionStatus: 'expired', hasActiveAccess: false };
    }
    const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
    const trialStatus: TrialStatus = endsMs - nowMs <= twoDaysMs ? 'expiring_soon' : 'active';
    return { trialStatus, subscriptionStatus: 'trialing', hasActiveAccess: true };
  }
  if (rawTrial === 'expired' || subStatus === 'expired' || subStatus === 'past_due') {
    return { trialStatus: 'expired', subscriptionStatus: 'expired', hasActiveAccess: false };
  }
  return { trialStatus: 'not_started', subscriptionStatus: subStatus, hasActiveAccess: false };
}

/**
 * Server-side authentication & multi-tenant RBAC middleware.
 * Never trusts org_id from request body/headers without verifying membership in organization_members.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Supabase PostgreSQL and Auth are not configured on this server.',
    });
  }

  try {
    const user = await verifySupabaseJwt(token);
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }

    const admin = getSupabaseAdmin();
    const requestedOrgId =
      typeof req.headers['x-org-id'] === 'string' ? req.headers['x-org-id'].trim() : undefined;

    if (requestedOrgId && !UUID_REGEX.test(requestedOrgId)) {
      return res.status(400).json({ error: 'Invalid x-org-id header format.' });
    }

    let query = admin
      .from('organization_members')
      .select(
        'org_id, role, organizations(id, name, plan_tier, trial_started_at, trial_ends_at, trial_status, subscription_status)'
      )
      .eq('user_id', user.id);

    if (requestedOrgId) {
      query = query.eq('org_id', requestedOrgId);
    }

    const { data: memberships, error } = await query.limit(1);
    if (error) {
      return res.status(500).json({ error: 'Failed to resolve organization membership.' });
    }

    const membership = memberships?.[0];
    if (!membership || !membership.organizations) {
      return res.status(403).json({
        code: 'NO_ORG_MEMBERSHIP',
        error: requestedOrgId
          ? 'Forbidden: You do not belong to the requested organization.'
          : 'No organization found for this user. Create an organization first.',
      });
    }

    const org = Array.isArray(membership.organizations)
      ? membership.organizations[0]
      : membership.organizations;

    const trialState = computeEffectiveTrialState(org);

    req.auth = {
      userId: user.id,
      email: user.email || '',
      orgId: org.id,
      orgName: org.name,
      planTier: normalizePlanTier(org.plan_tier),
      role: (membership.role as OrgRole) || 'member',
      trialStartedAt: org.trial_started_at ?? null,
      trialEndsAt: org.trial_ends_at ?? null,
      trialStatus: trialState.trialStatus,
      subscriptionStatus: trialState.subscriptionStatus,
      hasActiveAccess: trialState.hasActiveAccess,
    };

    return next();
  } catch {
    return res.status(401).json({ error: 'Authentication verification failed.' });
  }
}

/**
 * Enforces owner or admin role for destructive or configuration-changing endpoints.
 */
export function requireOrgAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.auth) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.auth.role !== 'owner' && req.auth.role !== 'admin') {
    return res.status(403).json({
      code: 'FORBIDDEN_ROLE',
      error: 'Only organization owners or admins can perform this action.',
    });
  }
  return next();
}
