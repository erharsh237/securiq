import type { PlanTier } from '../../middleware/auth';

export interface PlanEntitlements {
  trialDays: number;
  maxAwsAccounts: number;
  maxVisibleFindings: number;
  manualScanning: boolean;
  automatedScanning: boolean;
  scheduledReconciliation: boolean;
  eventDrivenIngestion: boolean;
  fullRemediationSnippets: boolean;
  verifyFixEnabled: boolean;
  slackAlerts: boolean;
  emailSecurityAlerts: boolean;
  inAppSecurityEvents: boolean;
  apiAccess: boolean;
  webhooksEnabled: boolean;
  buyerPdfExport: boolean;
  hostedTrustCenter: boolean;
  githubPrAutomation: boolean;
  evidenceHistoryDays: number;
}

const ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  seed: {
    trialDays: 7,
    maxAwsAccounts: 3,
    maxVisibleFindings: Number.POSITIVE_INFINITY,
    manualScanning: true,
    automatedScanning: false,
    scheduledReconciliation: false,
    eventDrivenIngestion: false,
    fullRemediationSnippets: true,
    verifyFixEnabled: true,
    slackAlerts: false,
    emailSecurityAlerts: false,
    inAppSecurityEvents: false,
    apiAccess: false,
    webhooksEnabled: false,
    buyerPdfExport: true,
    hostedTrustCenter: false,
    githubPrAutomation: false,
    evidenceHistoryDays: 90,
  },
  scale: {
    trialDays: 7,
    maxAwsAccounts: 5,
    maxVisibleFindings: Number.POSITIVE_INFINITY,
    manualScanning: true,
    automatedScanning: true,
    scheduledReconciliation: true,
    eventDrivenIngestion: true,
    fullRemediationSnippets: true,
    verifyFixEnabled: true,
    slackAlerts: true,
    emailSecurityAlerts: true,
    inAppSecurityEvents: true,
    apiAccess: true,
    webhooksEnabled: true,
    buyerPdfExport: true,
    hostedTrustCenter: true,
    githubPrAutomation: true,
    evidenceHistoryDays: 365,
  },
};

export function getPlanEntitlements(planTier: PlanTier): PlanEntitlements {
  return planTier === 'scale' ? ENTITLEMENTS.scale : ENTITLEMENTS.seed;
}

export type EntitlementFeature =
  | 'manualScanning'
  | 'automatedScanning'
  | 'scheduledReconciliation'
  | 'eventDrivenIngestion'
  | 'slackAlerts'
  | 'emailSecurityAlerts'
  | 'inAppSecurityEvents'
  | 'apiAccess'
  | 'webhooksEnabled'
  | 'hostedTrustCenter'
  | 'githubPrAutomation';

export interface AuthContextLike {
  planTier: PlanTier;
  hasActiveAccess: boolean;
  trialStatus: string;
  subscriptionStatus: string;
}

export interface AuthorizationDecision {
  allowed: boolean;
  status: number;
  code?: string;
  error?: string;
  entitlements: PlanEntitlements;
}

/**
 * Authoritative server-side entitlement & subscription state check.
 * Rejects expired, cancelled, past_due, or unactivated subscriptions before checking plan tier.
 */
export function authorizeFeature(
  auth: AuthContextLike,
  feature?: EntitlementFeature
): AuthorizationDecision {
  const entitlements = getPlanEntitlements(auth.planTier);

  if (!auth.hasActiveAccess) {
    const isCancelled = auth.subscriptionStatus === 'cancelled' || auth.trialStatus === 'cancelled';
    return {
      allowed: false,
      status: 403,
      code: isCancelled ? 'SUBSCRIPTION_CANCELLED' : 'TRIAL_EXPIRED',
      error: isCancelled
        ? 'Your subscription has been cancelled. Reactivate a plan to continue.'
        : 'Your trial or subscription is inactive or expired. Subscribe to continue.',
      entitlements,
    };
  }

  if (feature && !entitlements[feature]) {
    return {
      allowed: false,
      status: 403,
      code: 'PLAN_LIMIT_REACHED',
      error: `This feature requires the Scale plan (₹32,999/mo).`,
      entitlements,
    };
  }

  return { allowed: true, status: 200, entitlements };
}

export function authorizeAwsAccountConnection(
  auth: AuthContextLike,
  currentAccountCount: number
): AuthorizationDecision {
  const base = authorizeFeature(auth);
  if (!base.allowed) return base;
  if (currentAccountCount >= base.entitlements.maxAwsAccounts) {
    return {
      allowed: false,
      status: 403,
      code: 'PLAN_LIMIT_REACHED',
      error: `Your ${auth.planTier.toUpperCase()} plan allows up to ${base.entitlements.maxAwsAccounts} AWS account(s). Upgrade to connect more.`,
      entitlements: base.entitlements,
    };
  }
  return base;
}

export function authorizeManualScan(auth: AuthContextLike): AuthorizationDecision {
  return authorizeFeature(auth, 'manualScanning');
}

export function authorizeScheduledMonitoring(auth: AuthContextLike): AuthorizationDecision {
  return authorizeFeature(auth, 'scheduledReconciliation');
}

export function authorizeApiAccess(auth: AuthContextLike): AuthorizationDecision {
  return authorizeFeature(auth, 'apiAccess');
}

export function authorizeWebhookAccess(auth: AuthContextLike): AuthorizationDecision {
  return authorizeFeature(auth, 'webhooksEnabled');
}
