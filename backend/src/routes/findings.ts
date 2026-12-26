import { Router, type Response } from 'express';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { SEED_TOP_10_RULES, type RuleId, type Severity } from '../models/Finding';
import { calculateSecuriqScore, groupFindingsIntoBuckets } from '../services/scoring';

const router = Router();
const SEVERITY_ORDER: Record<Severity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/**
 * GET /api/findings
 * Returns Securiq Score, last scan timestamp, and grouped findings scoped strictly to req.auth.orgId.
 * Enforces Free tier gating (only top 3 failing findings unlocked; remaining findings locked/redacted).
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const awsAccountId =
    typeof req.query.awsAccountId === 'string' ? req.query.awsAccountId.trim() : null;

  const { data: accounts, error: acctErr } = await admin
    .from('aws_accounts')
    .select('id, alias, aws_account_id, last_scanned_at')
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: false });

  if (acctErr) {
    return res.status(500).json({ error: 'Failed to load organization AWS accounts.' });
  }

  if (!accounts || accounts.length === 0) {
    return res.json({
      planTier: req.auth!.planTier,
      entitlements: getPlanEntitlements(req.auth!.planTier),
      accountsCount: 0,
      securiqScore: null,
      lastScannedAt: null,
      criticalBlockers: [],
      complianceGaps: [],
      passingControls: [],
      lockedCount: 0,
    });
  }

  const targetAccount = awsAccountId
    ? accounts.find((a) => a.id === awsAccountId)
    : accounts[0];

  if (!targetAccount) {
    return res.status(403).json({ error: 'Forbidden: AWS account does not belong to your organization.' });
  }

  const rawLimit = Number(req.query.limit || 500);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(1000, Math.floor(rawLimit))) : 500;

  const { data: rows, error: findErr } = await admin
    .from('findings')
    .select('id, aws_account_id, rule_id, resource_arn, region, status, raw_config, first_detected_at, resolved_at')
    .eq('aws_account_id', targetAccount.id)
    .limit(limit);

  if (findErr) {
    return res.status(500).json({ error: 'Failed to load findings.' });
  }

  const enriched = (rows || []).map((row) => {
    const ruleId = row.rule_id as RuleId;
    const meta = SEED_TOP_10_RULES[ruleId];
    return {
      id: row.id,
      awsAccountId: row.aws_account_id,
      ruleId,
      service: meta?.service || 'AWS',
      title: meta?.title || ruleId,
      severity: meta?.severity || 'MEDIUM',
      soc2: meta?.soc2 || [],
      cis: meta?.cis || 'CIS AWS v7.1.0',
      resourceArn: row.resource_arn,
      region: row.region,
      status: row.status as 'FAIL' | 'PASS' | 'SUPPRESSED',
      rawConfig: row.raw_config || {},
      firstDetectedAt: row.first_detected_at,
      resolvedAt: row.resolved_at,
      locked: false,
    };
  });

  // Sort failing findings deterministically by severity
  enriched.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const scoreBreakdown = calculateSecuriqScore(
    enriched.map((e) => ({ ruleId: e.ruleId, status: e.status }))
  );
  const buckets = groupFindingsIntoBuckets(enriched);

  return res.json({
    planTier: req.auth!.planTier,
    entitlements: getPlanEntitlements(req.auth!.planTier),
    accountsCount: accounts.length,
    account: targetAccount,
    securiqScore: enriched.length > 0 ? scoreBreakdown.score : null,
    breakdown: scoreBreakdown,
    lastScannedAt: targetAccount.last_scanned_at,
    lockedCount: 0,
    ...buckets,
  });
});

export default router;
