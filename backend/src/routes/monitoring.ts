import { Router, type Request, type Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { ingestCloudEvent, verifyEventIngestionSecret } from '../monitoring/eventIngestion';
import {
  deriveHonestMonitoringStatus,
  runAccountReconciliation,
} from '../monitoring/monitoringOrchestrator';

const router = Router();

/**
 * POST /api/monitoring/events/ingest
 * Receives forwarded AWS EventBridge CloudTrail Management Events.
 * Protected by shared HMAC/secret header (x-securiq-event-secret).
 */
router.post('/events/ingest', async (req: Request, res: Response) => {
  const secret = req.header('x-securiq-event-secret');
  if (!verifyEventIngestionSecret(secret)) {
    return res.status(401).json({ error: 'Invalid event ingestion secret.' });
  }

  const result = await ingestCloudEvent(req.body);
  if (!result.accepted) {
    return res.status(400).json({ error: result.reason || 'Event rejected.' });
  }
  return res.status(result.duplicate ? 200 : 202).json(result);
});

/**
 * GET /api/monitoring/health
 * Returns honest monitoring mode, event freshness, and reconciliation timestamps per account.
 */
router.get('/health', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const { data: accounts, error } = await admin
    .from('aws_accounts')
    .select(
      'id, alias, aws_account_id, status, monitoring_mode, monitoring_status, event_bus_configured, last_event_at, last_reconciliation_at, last_scanned_at, last_error'
    )
    .eq('org_id', req.auth!.orgId)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: 'Failed to load monitoring health.' });
  }

  const { data: recentEvents } = await admin
    .from('monitoring_events')
    .select('id, aws_account_id, event_source, event_name, region, actor_identity, plain_english_summary, processing_status, event_time, received_at, error_message')
    .eq('org_id', req.auth!.orgId)
    .order('received_at', { ascending: false })
    .limit(25);

  const normalizedAccounts = (accounts || []).map((acct) => ({
    ...acct,
    monitoring_status: deriveHonestMonitoringStatus(acct),
    eventIngestionConfigured: Boolean(process.env.SECURIQ_EVENT_INGESTION_SECRET),
  }));

  return res.json({
    accounts: normalizedAccounts,
    recentEvents: recentEvents || [],
  });
});

/**
 * POST /api/monitoring/reconcile
 * Triggers immediate inventory discovery + deterministic evaluation for an account.
 */
router.post('/reconcile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (req.auth!.planTier !== 'scale') {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Automated monitoring and reconciliation require the Scale plan ($399/mo).',
    });
  }
  if (!req.auth!.hasActiveAccess && req.auth!.trialStatus === 'expired') {
    return res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial has expired. Subscribe to resume automated monitoring.',
    });
  }
  const awsAccountId = typeof req.body?.awsAccountId === 'string' ? req.body.awsAccountId : '';
  if (!awsAccountId) {
    return res.status(400).json({ error: 'awsAccountId is required.' });
  }

  try {
    const result = await runAccountReconciliation({
      orgId: req.auth!.orgId,
      orgName: req.auth!.orgName,
      planTier: req.auth!.planTier,
      awsAccountUuid: awsAccountId,
    });
    return res.json(result);
  } catch (err: unknown) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Reconciliation failed.' });
  }
});

export default router;
