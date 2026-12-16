import { Router, type Response } from 'express';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { SEED_TOP_10_RULES, type RuleId } from '../models/Finding';
import { generateRemediationForFinding } from '../remediation';
import { analyzeTerraformHcl } from '../remediation/terraformGuard/analyzer';
import { executeAccountScan } from '../services/scanService';

const router = Router();

async function loadAuthorizedFinding(findingId: string, orgId: string) {
  const admin = getSupabaseAdmin();
  const { data: finding, error } = await admin
    .from('findings')
    .select('id, aws_account_id, rule_id, resource_arn, region, status, raw_config, aws_accounts!inner(id, org_id)')
    .eq('id', findingId)
    .eq('aws_accounts.org_id', orgId)
    .single();

  if (error || !finding) return null;
  return finding;
}

/**
 * GET /api/fix/:findingId
 * Returns read-only Terraform HCL & AWS CLI remediation snippets.
 * Enforces Free tier limit (top 3 failing findings unlocked only).
 */
router.get('/:findingId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const findingId = Array.isArray(req.params.findingId)
    ? req.params.findingId[0]
    : req.params.findingId;
  const finding = await loadAuthorizedFinding(findingId, req.auth!.orgId);
  if (!finding) {
    return res.status(404).json({ error: 'Finding not found in your organization.' });
  }

  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if (!entitlements.fullRemediationSnippets) {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Upgrade to Seed ($149/mo) to unlock Terraform HCL and AWS CLI remediation.',
    });
  }

  const ruleId = finding.rule_id as RuleId;
  const meta = SEED_TOP_10_RULES[ruleId];
  const snippets = generateRemediationForFinding({
    ruleId,
    resourceArn: finding.resource_arn,
    region: finding.region,
    rawConfig: (finding.raw_config as Record<string, unknown>) || {},
  });

  return res.json({
    findingId: finding.id,
    ruleId,
    title: meta?.title || ruleId,
    severity: meta?.severity || 'MEDIUM',
    soc2: meta?.soc2 || [],
    cis: meta?.cis || 'CIS AWS v7.1.0',
    resourceArn: finding.resource_arn,
    region: finding.region,
    status: finding.status,
    remediation: snippets,
  });
});

/**
 * POST /api/fix/:findingId/verify
 * Triggers a targeted read-only re-scan of the affected resource.
 */
router.post('/:findingId/verify', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const entitlements = getPlanEntitlements(req.auth!.planTier);
  if (!entitlements.verifyFixEnabled) {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Upgrade to Seed ($149/mo) to run 1-click Verify Fix re-scans.',
    });
  }
  const findingId = Array.isArray(req.params.findingId)
    ? req.params.findingId[0]
    : req.params.findingId;
  const finding = await loadAuthorizedFinding(findingId, req.auth!.orgId);
  if (!finding) {
    return res.status(404).json({ error: 'Finding not found in your organization.' });
  }

  try {
    const result = await executeAccountScan({
      orgId: req.auth!.orgId,
      orgName: req.auth!.orgName,
      planTier: req.auth!.planTier,
      awsAccountId: finding.aws_account_id,
      triggerType: 'verify_fix',
      targetRuleId: finding.rule_id as RuleId,
      targetResourceArn: finding.resource_arn,
    });

    return res.json({
      verified: true,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verify Fix re-scan failed.';
    return res.status(500).json({ error: message });
  }
});

/**
 * POST /api/fix/analyze-terraform
 * Pre-Deploy Terraform PR Guard: scans submitted .tf snippet for AWS misconfigurations.
 */
router.post('/analyze-terraform', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const hcl = typeof req.body?.hcl === 'string' ? req.body.hcl : '';
  if (!hcl.trim()) {
    return res.status(400).json({ error: 'Terraform HCL content is required.' });
  }
  const analysis = analyzeTerraformHcl(hcl);
  return res.json(analysis);
});

export default router;
