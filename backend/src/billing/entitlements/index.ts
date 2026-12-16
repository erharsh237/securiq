import type { PlanTier } from '../../middleware/auth';

export interface PlanEntitlements {
  maxAwsAccounts: number;
  maxVisibleFindings: number;
  scheduledReconciliation: boolean;
  eventDrivenIngestion: boolean;
  fullRemediationSnippets: boolean;
  verifyFixEnabled: boolean;
  slackAlerts: boolean;
  buyerPdfExport: boolean;
  hostedTrustCenter: boolean;
  githubPrAutomation: boolean;
  evidenceHistoryDays: number;
}

const ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  free: {
    maxAwsAccounts: 1,
    maxVisibleFindings: 3,
    scheduledReconciliation: false,
    eventDrivenIngestion: false,
    fullRemediationSnippets: false,
    verifyFixEnabled: false,
    slackAlerts: false,
    buyerPdfExport: false,
    hostedTrustCenter: false,
    githubPrAutomation: false,
    evidenceHistoryDays: 30,
  },
  seed: {
    maxAwsAccounts: 3,
    maxVisibleFindings: Number.POSITIVE_INFINITY,
    scheduledReconciliation: true,
    eventDrivenIngestion: true,
    fullRemediationSnippets: true,
    verifyFixEnabled: true,
    slackAlerts: true,
    buyerPdfExport: true,
    hostedTrustCenter: false,
    githubPrAutomation: false,
    evidenceHistoryDays: 90,
  },
  scale: {
    maxAwsAccounts: Number.POSITIVE_INFINITY,
    maxVisibleFindings: Number.POSITIVE_INFINITY,
    scheduledReconciliation: true,
    eventDrivenIngestion: true,
    fullRemediationSnippets: true,
    verifyFixEnabled: true,
    slackAlerts: true,
    buyerPdfExport: true,
    hostedTrustCenter: true,
    githubPrAutomation: true,
    evidenceHistoryDays: 365,
  },
};

export function getPlanEntitlements(planTier: PlanTier): PlanEntitlements {
  return ENTITLEMENTS[planTier] || ENTITLEMENTS.free;
}
