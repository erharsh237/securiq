import crypto from 'node:crypto';
import { recordAuditLog } from '../audit/auditLogger';
import { getSupabaseAdmin } from '../config/supabase';
import { awsAdapter } from '../providers/aws/awsAdapter';
import { executeAccountScan } from '../services/scanService';

export function verifyEventIngestionSecret(providedSecret: string | undefined): boolean {
  const configured = process.env.SECURIQ_EVENT_INGESTION_SECRET || '';
  if (!configured || !providedSecret) return false;
  const a = Buffer.from(configured, 'utf8');
  const b = Buffer.from(providedSecret, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function ingestCloudEvent(payload: unknown): Promise<{
  accepted: boolean;
  duplicate?: boolean;
  reason?: string;
  eventId?: string;
}> {
  const normalized = awsAdapter.normalizeEvent(payload);
  if (!normalized) {
    return { accepted: false, reason: 'Invalid or unsupported cloud event payload.' };
  }

  const admin = getSupabaseAdmin();
  const { data: account } = await admin
    .from('aws_accounts')
    .select('id, org_id, alias, organizations(name, plan_tier)')
    .eq('aws_account_id', normalized.accountExternalRef)
    .neq('status', 'disconnected')
    .single();

  if (!account) {
    return { accepted: false, reason: 'No active connected AWS account matched event account ID.' };
  }

  // Idempotency check via UNIQUE(aws_account_id, provider_event_id)
  const { data: inserted, error: insertErr } = await admin
    .from('monitoring_events')
    .insert({
      org_id: account.org_id,
      aws_account_id: account.id,
      provider_event_id: normalized.providerEventId,
      event_source: normalized.eventSource,
      event_name: normalized.eventName,
      region: normalized.region,
      affected_resource_arn: normalized.affectedResourceArn || null,
      actor_identity: normalized.actorIdentity || null,
      plain_english_summary: normalized.plainEnglishSummary || null,
      processing_status: 'received',
      event_time: normalized.eventTime,
    })
    .select('id')
    .single();

  if (insertErr) {
    if (insertErr.code === '23505') {
      return { accepted: true, duplicate: true, reason: 'Duplicate event ignored.' };
    }
    return { accepted: false, reason: 'Failed to persist monitoring event.' };
  }

  const orgMeta = Array.isArray(account.organizations)
    ? account.organizations[0]
    : (account.organizations as {
        name?: string;
        plan_tier?: 'seed' | 'scale';
        trial_ends_at?: string | null;
        trial_status?: string | null;
        subscription_status?: string | null;
      } | null);

  if (orgMeta?.plan_tier !== 'scale') {
    await admin
      .from('monitoring_events')
      .update({
        processing_status: 'failed',
        error_message: 'Event-driven automated monitoring requires an active Scale plan.',
      })
      .eq('id', inserted.id);
    return {
      accepted: false,
      reason: 'Event-driven automated monitoring requires the Scale plan ($399/mo).',
      eventId: inserted.id,
    };
  }

  try {
    await executeAccountScan({
      orgId: account.org_id,
      orgName: orgMeta?.name || 'Organization',
      planTier: 'scale',
      awsAccountId: account.id,
      triggerType: 'scheduled',
      targetResourceArn: normalized.affectedResourceArn,
    });

    const now = new Date().toISOString();
    await admin
      .from('monitoring_events')
      .update({ processing_status: 'processed' })
      .eq('id', inserted.id);

    await admin
      .from('aws_accounts')
      .update({
        event_bus_configured: true,
        monitoring_mode: 'event_driven_and_reconciliation',
        monitoring_status: 'active',
        last_event_at: now,
        last_reconciliation_at: now,
        last_error: null,
      })
      .eq('id', account.id);

    await recordAuditLog({
      orgId: account.org_id,
      action: 'monitoring.event_processed',
      resourceType: 'aws_account',
      resourceId: account.id,
      metadata: {
        eventSource: normalized.eventSource,
        eventName: normalized.eventName,
        region: normalized.region,
      },
    });

    return { accepted: true, eventId: inserted.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Targeted evaluation failed';
    await admin
      .from('monitoring_events')
      .update({ processing_status: 'failed', error_message: msg })
      .eq('id', inserted.id);

    await admin
      .from('aws_accounts')
      .update({ monitoring_status: 'degraded', last_error: msg })
      .eq('id', account.id);

    return { accepted: false, reason: msg, eventId: inserted.id };
  }
}
