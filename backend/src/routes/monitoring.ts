import { Router, type Request, type Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest } from '../middleware/auth';
import { ingestCloudEvent, verifyEventIngestionSecret } from '../monitoring/eventIngestion';
import {
  deriveHonestMonitoringStatus,
  runAccountReconciliation,
} from '../monitoring/monitoringOrchestrator';
import { publishMonitoringEvent, subscribeMonitoringEvents } from '../monitoring/realtimeBus';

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
    publishMonitoringEvent(req.auth!.orgId, {
      type: 'reconciliation_completed',
      orgId: req.auth!.orgId,
      awsAccountId,
      summary: 'Reconciliation complete',
      timestamp: new Date().toISOString(),
    });
    return res.json(result);
  } catch (err: unknown) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Reconciliation failed.' });
  }
});

/**
 * GET /api/monitoring/stream
 * Real-time SSE stream for Scale organizations only (never accessible on Seed or expired trials).
 */
router.get('/stream', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.auth!.planTier !== 'scale') {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Real-time monitoring stream requires the Scale plan (₹32,999/mo).',
    });
  }
  if (!req.auth!.hasActiveAccess) {
    return res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial or subscription is inactive. Subscribe to access real-time monitoring.',
    });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const orgId = req.auth!.orgId;
  const sendFrame = (eventName: string, data: unknown) => {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendFrame('connected', {
    type: 'connected',
    orgId,
    timestamp: new Date().toISOString(),
  });

  const unsubscribe = subscribeMonitoringEvents(orgId, (payload) => {
    sendFrame(payload.type, payload);
  });

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
    res.end();
  });
});

/**
 * POST /api/monitoring/mode
 * Pause or resume automated monitoring for a Scale AWS account.
 */
router.post('/mode', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (req.auth!.planTier !== 'scale') {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Automated monitoring controls require the Scale plan (₹32,999/mo).',
    });
  }
  if (!req.auth!.hasActiveAccess) {
    return res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Your Scale trial or subscription is inactive.',
    });
  }

  const awsAccountId = typeof req.body?.awsAccountId === 'string' ? req.body.awsAccountId : '';
  const mode = req.body?.mode === 'paused' ? 'paused' : req.body?.mode === 'active' ? 'active' : null;
  if (!awsAccountId || !mode) {
    return res.status(400).json({ error: 'awsAccountId and mode ("active" | "paused") are required.' });
  }

  const admin = getSupabaseAdmin();
  const { data: acct } = await admin
    .from('aws_accounts')
    .select('id, event_bus_configured')
    .eq('id', awsAccountId)
    .eq('org_id', req.auth!.orgId)
    .single();

  if (!acct) {
    return res.status(404).json({ error: 'AWS account not found in your organization.' });
  }

  const nextMonitoringMode =
    mode === 'paused'
      ? 'paused'
      : acct.event_bus_configured
        ? 'event_driven_and_reconciliation'
        : 'reconciliation_only';

  const { error } = await admin
    .from('aws_accounts')
    .update({
      monitoring_mode: nextMonitoringMode,
      monitoring_status: mode === 'paused' ? 'paused' : acct.event_bus_configured ? 'active' : 'reconciliation_only',
    })
    .eq('id', awsAccountId)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to update monitoring mode.' });
  }

  return res.json({ ok: true, awsAccountId, monitoringMode: nextMonitoringMode });
});

/**
 * GET /api/monitoring/eventbridge-template
 * Generates an AWS CloudFormation template for Scale customers to stream CloudTrail events in real time.
 */
router.get('/eventbridge-template', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.auth!.planTier !== 'scale') {
    return res.status(403).json({
      code: 'PLAN_LIMIT_REACHED',
      error: 'Real-time EventBridge streaming requires the Scale plan (₹32,999/mo).',
    });
  }
  const backendUrl = (process.env.BACKEND_PUBLIC_URL || 'https://api.securiq.co').replace(/\/+$/, '');
  const yaml = `AWSTemplateFormatVersion: '2010-09-09'
Description: Securiq Scale Real-Time CloudTrail EventBridge Stream
Parameters:
  SecuriqIngestionSecret:
    Type: String
    NoEcho: true
    Description: Shared x-securiq-event-secret provided by Securiq
Resources:
  SecuriqEventConnection:
    Type: AWS::Events::Connection
    Properties:
      Name: SecuriqRealtimeConnection
      AuthorizationType: API_KEY
      AuthParameters:
        ApiKeyAuthParameters:
          ApiKeyName: x-securiq-event-secret
          ApiKeyValue: !Ref SecuriqIngestionSecret
  SecuriqApiDestination:
    Type: AWS::Events::ApiDestination
    Properties:
      Name: SecuriqRealtimeIngest
      ConnectionArn: !GetAtt SecuriqEventConnection.Arn
      InvocationEndpoint: ${backendUrl}/api/monitoring/events/ingest
      HttpMethod: POST
      InvocationRateLimitPerSecond: 20
  SecuriqEventBridgeRole:
    Type: AWS::IAM::Role
    Properties:
      AssumeRolePolicyDocument:
        Version: '2010-10-17'
        Statement:
          - Effect: Allow
            Principal:
              Service: events.amazonaws.com
            Action: sts:AssumeRole
      Policies:
        - PolicyName: InvokeSecuriqDestination
          PolicyDocument:
            Version: '2010-09-17'
            Statement:
              - Effect: Allow
                Action: events:InvokeApiDestination
                Resource: !GetAtt SecuriqApiDestination.Arn
  SecuriqCloudTrailRule:
    Type: AWS::Events::Rule
    Properties:
      Name: SecuriqRealtimeSecurityEvents
      Description: Stream IAM, S3, EC2, RDS, KMS, and CloudTrail changes to Securiq in real time
      EventPattern:
        source:
          - aws.iam
          - aws.s3
          - aws.ec2
          - aws.rds
          - aws.kms
          - aws.cloudtrail
        detail-type:
          - AWS API Call via CloudTrail
      State: ENABLED
      Targets:
        - Id: SecuriqIngestTarget
          Arn: !GetAtt SecuriqApiDestination.Arn
          RoleArn: !GetAtt SecuriqEventBridgeRole.Arn
`;
  res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="securiq-scale-eventbridge.yaml"');
  return res.send(yaml);
});

export default router;
