import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest, type PlanTier } from '../middleware/auth';
import { runWebsiteSecurityAudit } from '../websiteAudit/auditEngine';

const router = Router();

const scanBodySchema = z.object({
  url: z.string().trim().min(3).max(255),
});

function formatAuditRowForTier(
  row: {
    id: string;
    target_url: string;
    domain: string;
    detected_platform: string;
    audit_score: number;
    audit_findings: unknown;
    malware_findings: unknown;
    malware_findings_count: number;
    scripts_analyzed: number;
    created_at: string;
  },
  _planTier: PlanTier
) {
  return {
    id: row.id,
    targetUrl: row.target_url,
    domain: row.domain,
    detectedPlatform: row.detected_platform,
    auditScore: row.audit_score,
    auditFindings: row.audit_findings || [],
    scriptsAnalyzed: row.scripts_analyzed,
    malwareFindingsCount: row.malware_findings_count,
    malwareLocked: false,
    malwareFindings: row.malware_findings || [],
    createdAt: row.created_at,
  };
}

/**
 * POST /api/website-audit/free-scan
 * Public / no-signup 1-Click Website Security Audit + side-by-side Malware/Magecart check.
 * Returns full auditFindings; locks malwareFindings server-side until upgraded to Seed+.
 */
router.post('/free-scan', async (req: Request, res: Response) => {
  const parsed = scanBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid website URL.' });
  }

  try {
    const result = await runWebsiteSecurityAudit(parsed.data.url);
    return res.status(200).json({
      planTier: 'free',
      audit: {
        id: `free-${Date.now()}`,
        targetUrl: result.targetUrl,
        domain: result.domain,
        detectedPlatform: result.detectedPlatform,
        auditScore: result.auditScore,
        auditFindings: result.auditFindings,
        scriptsAnalyzed: result.scriptsAnalyzed,
        malwareFindingsCount: result.malwareFindings.length,
        malwareLocked: true,
        malwareFindings: [],
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Website scan failed.';
    return res.status(400).json({ error: msg });
  }
});

/**
 * POST /api/website-audit/scan
 * Authenticated Website Security Audit + side-by-side Malware/Magecart Skimmer scan.
 * Stores both in DB; locks malwareFindings server-side on Free plan so upgrading unlocks immediately without rescanning.
 */
router.post('/scan', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = scanBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid website URL.' });
  }

  try {
    const result = await runWebsiteSecurityAudit(parsed.data.url);
    const admin = getSupabaseAdmin();

    const { data: saved, error } = await admin
      .from('website_audits')
      .insert({
        org_id: req.auth!.orgId,
        target_url: result.targetUrl,
        domain: result.domain,
        detected_platform: result.detectedPlatform,
        audit_score: result.auditScore,
        audit_findings: result.auditFindings,
        malware_findings: result.malwareFindings,
        malware_findings_count: result.malwareFindings.length,
        scripts_analyzed: result.scriptsAnalyzed,
      })
      .select('*')
      .single();

    if (error || !saved) {
      return res.status(500).json({ error: 'Failed to save website audit results.' });
    }

    return res.status(201).json({
      planTier: req.auth!.planTier,
      audit: formatAuditRowForTier(saved, req.auth!.planTier),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Website scan failed.';
    return res.status(400).json({ error: msg });
  }
});

/**
 * GET /api/website-audit/history
 * Returns stored website audits for the org.
 * When an org upgrades from Free to Seed/Scale, stored malwareFindings unlock immediately with no rescan.
 */
router.get('/history', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('website_audits')
    .select('*')
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: false })
    .limit(15);

  if (error) {
    return res.status(500).json({ error: 'Failed to load website audit history.' });
  }

  return res.json({
    planTier: req.auth!.planTier,
    audits: (data || []).map((row) => formatAuditRowForTier(row, req.auth!.planTier)),
  });
});

export default router;
