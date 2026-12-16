import { Router, type Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

/**
 * GET /api/activity
 * Returns tenant-isolated security activity timeline (audit logs + monitoring events).
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();

  const [{ data: auditLogs, error: auditErr }, { data: monitoringEvents }, { data: findingEvents }] =
    await Promise.all([
      admin
        .from('audit_logs')
        .select('id, action, resource_type, resource_id, metadata, created_at')
        .eq('org_id', req.auth!.orgId)
        .order('created_at', { ascending: false })
        .limit(30),
      admin
        .from('monitoring_events')
        .select('id, event_source, event_name, region, processing_status, received_at')
        .eq('org_id', req.auth!.orgId)
        .order('received_at', { ascending: false })
        .limit(20),
      admin
        .from('finding_events')
        .select('id, finding_id, event_type, previous_state, new_state, actor_type, created_at')
        .eq('org_id', req.auth!.orgId)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

  if (auditErr) {
    return res.status(500).json({ error: 'Failed to load activity timeline.' });
  }

  return res.json({
    auditLogs: auditLogs || [],
    monitoringEvents: monitoringEvents || [],
    findingEvents: findingEvents || [],
  });
});

export default router;
