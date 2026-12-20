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
