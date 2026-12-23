import { recordAuditLog } from '../audit/auditLogger';
import { getSupabaseAdmin } from '../config/supabase';
import { persistInventorySnapshot } from '../inventory/assetRepository';
import { awsAdapter } from '../providers/aws/awsAdapter';
import type { MonitoringHealthStatus } from '../providers/core/types';
import { executeAccountScan } from '../services/scanService';

export function deriveHonestMonitoringStatus(account: {
  status: string;
  monitoring_mode?: string;
  event_bus_configured?: boolean;
  last_error?: string | null;
}): MonitoringHealthStatus {
  if (account.status === 'error' || account.status === 'disconnected') {
    return 'connection_error';
  }
  if (account.monitoring_mode === 'paused') {
    return 'paused';
  }
  if (account.last_error) {
    return 'degraded';
  }
  if (account.event_bus_configured && account.monitoring_mode === 'event_driven_and_reconciliation') {
    return 'active';
  }
  return 'reconciliation_only';
}

export async function runAccountReconciliation(params: {
  orgId: string;
  orgName: string;
  planTier: 'seed' | 'scale';
  awsAccountUuid: string;
}) {
  if (params.planTier !== 'scale') {
    throw Object.assign(
      new Error('Automated monitoring and reconciliation require the Scale plan ($399/mo).'),
      { status: 403, code: 'PLAN_LIMIT_REACHED' }
    );
  }
  const admin = getSupabaseAdmin();
  const { data: account, error } = await admin
    .from('aws_accounts')
    .select('id, org_id, alias, role_arn, external_id, status, event_bus_configured, monitoring_mode')
    .eq('id', params.awsAccountUuid)
    .eq('org_id', params.orgId)
    .single();

  if (error || !account) {
    throw Object.assign(new Error('AWS account not found in your organization.'), { status: 404 });
  }

  try {
    const inventory = await awsAdapter.discoverInventory({
      roleArn: account.role_arn,
      externalId: account.external_id,
    });

    const persisted = await persistInventorySnapshot({
      orgId: params.orgId,
      awsAccountUuid: account.id,
      assets: inventory.assets,
      relationships: inventory.relationships,
    });

    const scanResult = await executeAccountScan({
      orgId: params.orgId,
      orgName: params.orgName,
      planTier: params.planTier,
      awsAccountId: account.id,
      triggerType: 'scheduled',
    });

    const now = new Date().toISOString();
    const partialErrorText =
      inventory.partialErrors.length > 0 ? inventory.partialErrors.join('; ') : null;

    const nextStatus = deriveHonestMonitoringStatus({
      status: 'connected',
      monitoring_mode: account.monitoring_mode,
      event_bus_configured: account.event_bus_configured,
      last_error: partialErrorText,
    });

    await admin
      .from('aws_accounts')
      .update({
        status: 'connected',
        monitoring_status: nextStatus,
        last_reconciliation_at: now,
        last_error: partialErrorText,
      })
      .eq('id', account.id);

    await recordAuditLog({
      orgId: params.orgId,
      action: 'monitoring.reconciliation_completed',
      resourceType: 'aws_account',
      resourceId: account.id,
      metadata: {
        assetsDiscovered: persisted.assetCount,
        relationshipsDiscovered: persisted.relationshipCount,
        securiqScore: scanResult.score,
        partialErrors: inventory.partialErrors.length,
      },
    });

    return {
      ...scanResult,
      assetsDiscovered: persisted.assetCount,
      relationshipsDiscovered: persisted.relationshipCount,
      monitoringStatus: nextStatus,
      partialErrors: inventory.partialErrors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Reconciliation failed';
    await admin
      .from('aws_accounts')
      .update({
        monitoring_status: 'connection_error',
        last_error: msg,
      })
      .eq('id', account.id);
    throw err;
  }
}

let orchestratorTimer: NodeJS.Timeout | null = null;

/**
 * Persistent reconciliation scheduler: queries Supabase for stale connected paid accounts
 * so scheduling survives backend restarts without relying on in-memory job queues.
 */
export function startMonitoringOrchestrator(): void {
  if (orchestratorTimer || process.env.DISABLE_BACKGROUND_ORCHESTRATOR === 'true') return;

  const intervalMs = Number(process.env.RECONCILIATION_POLL_MS || 15 * 60 * 1000);
  orchestratorTimer = setInterval(async () => {
    try {
      const admin = getSupabaseAdmin();
      const staleCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: dueAccounts } = await admin
        .from('aws_accounts')
        .select('id, org_id, organizations(name, plan_tier, trial_ends_at, trial_status, subscription_status)')
        .eq('status', 'connected')
        .neq('monitoring_mode', 'paused')
        .or(`last_reconciliation_at.is.null,last_reconciliation_at.lt.${staleCutoff}`)
        .limit(5);

      for (const acct of dueAccounts || []) {
        const org = Array.isArray(acct.organizations)
          ? acct.organizations[0]
          : (acct.organizations as {
              name?: string;
              plan_tier?: 'seed' | 'scale';
              trial_ends_at?: string | null;
              trial_status?: string | null;
              subscription_status?: string | null;
            } | null);
        // Only Scale accounts with active subscription/trial receive automated monitoring
        if (org?.plan_tier !== 'scale') continue;
        const isActiveSub = org.subscription_status === 'active' || org.trial_status === 'converted';
        const isActiveTrial = org.trial_ends_at ? new Date(org.trial_ends_at).getTime() > Date.now() : false;
        if (!isActiveSub && !isActiveTrial) continue;

        // Durable job lock & lifecycle tracking in monitoring_jobs (safe fallback if table not yet migrated)
        let jobId: string | null = null;
        try {
          const lockUntil = new Date(Date.now() + 10 * 60 * 1000).toISOString();
          const { data: jobRow } = await admin
            .from('monitoring_jobs')
            .insert({
              org_id: acct.org_id,
              aws_account_id: acct.id,
              job_type: 'reconciliation',
              status: 'running',
              locked_until: lockUntil,
              locked_by: `worker_${process.pid}`,
              started_at: new Date().toISOString(),
            })
            .select('id')
            .single();
          jobId = jobRow?.id ?? null;
        } catch {
          // Unique active index prevents duplicate concurrent jobs; skip if already locked
        }

        try {
          await runAccountReconciliation({
            orgId: acct.org_id,
            orgName: org.name || 'Organization',
            planTier: 'scale',
            awsAccountUuid: acct.id,
          });
          if (jobId) {
            await admin
              .from('monitoring_jobs')
              .update({
                status: 'completed',
                completed_at: new Date().toISOString(),
                locked_until: null,
              })
              .eq('id', jobId);
          }
        } catch (jobErr) {
          if (jobId) {
            const msg = jobErr instanceof Error ? jobErr.message.slice(0, 300) : 'Reconciliation failed';
            await admin
              .from('monitoring_jobs')
              .update({
                status: 'retry_scheduled',
                retry_count: 1,
                next_run_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
                locked_until: null,
                error_classification: 'reconciliation_error',
                last_error: msg,
              })
              .eq('id', jobId);
          }
        }
      }
    } catch {
      // Resilient background loop
    }
  }, intervalMs);
}
