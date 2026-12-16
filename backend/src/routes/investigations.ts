import { Router, type Response } from 'express';
import { generateGroundedExplanation } from '../intelligence/aiProvider';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { buildContextualInvestigations } from '../security/investigations/investigationEngine';

const router = Router();

/**
 * GET /api/investigations
 * Returns contextual security investigations derived from live findings and resource relationships.
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await buildContextualInvestigations(req.auth!.orgId);
    return res.json(result);
  } catch {
    return res.status(500).json({ error: 'Failed to build contextual investigations.' });
  }
});

/**
 * POST /api/investigations/explain
 * Generates a grounded explanation for a specific finding without inventing facts.
 */
router.post('/explain', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { ruleId, title, severity, resourceArn, region, evidence } = req.body || {};
  if (!ruleId || !resourceArn) {
    return res.status(400).json({ error: 'ruleId and resourceArn are required.' });
  }

  const explanation = await generateGroundedExplanation({
    ruleId: String(ruleId),
    title: String(title || ruleId),
    severity: String(severity || 'MEDIUM'),
    resourceArn: String(resourceArn),
    region: String(region || 'global'),
    evidence: evidence && typeof evidence === 'object' ? evidence : {},
  });

  return res.json({ explanation });
});

export default router;
