import { Router, type Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

/**
 * GET /api/assets
 * Returns normalized cloud asset inventory and verified resource relationships for the org.
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const resourceType =
    typeof req.query.resourceType === 'string' ? req.query.resourceType.trim() : '';
  const exposure = typeof req.query.exposure === 'string' ? req.query.exposure.trim() : '';

  const rawLimit = Number(req.query.limit || 500);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(1000, Math.floor(rawLimit))) : 500;

  let query = admin
    .from('cloud_assets')
    .select(
      'id, aws_account_id, provider, region, resource_type, resource_id, resource_name, exposure_status, config_snapshot, status, first_discovered_at, last_observed_at'
    )
    .eq('org_id', req.auth!.orgId)
    .eq('status', 'active')
    .order('last_observed_at', { ascending: false })
    .limit(limit);

  if (resourceType) {
    query = query.eq('resource_type', resourceType);
  }
  if (exposure) {
    query = query.eq('exposure_status', exposure);
  }

  const [{ data: assets, error: assetErr }, { data: relationships }] = await Promise.all([
    query,
    admin
      .from('asset_relationships')
      .select('id, source_asset_id, target_asset_id, relationship_type, confidence, evidence')
      .eq('org_id', req.auth!.orgId)
      .limit(1000),
  ]);

  if (assetErr) {
    return res.status(500).json({ error: 'Failed to load cloud asset inventory.' });
  }

  return res.json({
    assets: assets || [],
    relationships: relationships || [],
  });
});

export default router;
