import { getSupabaseAdmin } from '../../config/supabase';
import type { Severity } from '../../models/Finding';

export type FindingLifecycleState =
  | 'DETECTED'
  | 'INVESTIGATING'
  | 'ACTION_REQUIRED'
  | 'REMEDIATION_AVAILABLE'
  | 'REMEDIATION_IN_PROGRESS'
  | 'VERIFYING'
  | 'RESOLVED'
  | 'STILL_OPEN'
  | 'VERIFICATION_FAILED'
  | 'ACCEPTED_RISK'
  | 'SUPPRESSED'
  | 'REGRESSED';

const SEVERITY_BASE_RISK: Record<Severity, number> = {
  CRITICAL: 90,
  HIGH: 72,
  MEDIUM: 48,
  LOW: 24,
};

export function computeFindingRiskScore(params: {
  severity: Severity;
  publicExposure?: boolean;
  regressionCount?: number;
}): number {
  let score = SEVERITY_BASE_RISK[params.severity] ?? 50;
  if (params.publicExposure) score += 8;
  if (params.regressionCount && params.regressionCount > 0) {
    score += Math.min(params.regressionCount * 4, 10);
  }
  return Math.max(0, Math.min(100, score));
}

export function resolveNextLifecycleState(params: {
  previousStatus: 'FAIL' | 'PASS' | 'SUPPRESSED' | null;
  newStatus: 'FAIL' | 'PASS';
  isVerifyFix: boolean;
}): FindingLifecycleState {
  if (params.newStatus === 'PASS') {
    return 'RESOLVED';
  }
  if (params.previousStatus === 'PASS' && params.newStatus === 'FAIL') {
    return 'REGRESSED';
  }
  if (params.isVerifyFix && params.newStatus === 'FAIL') {
    return 'STILL_OPEN';
  }
  return 'REMEDIATION_AVAILABLE';
}

export async function recordFindingLifecycleEvent(params: {
  orgId: string;
  findingId: string;
  eventType: string;
  previousState?: string | null;
  newState: string;
  actorType?: 'system' | 'user' | 'event_ingestion' | 'reconciliation';
  actorId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = getSupabaseAdmin();
    await admin.from('finding_events').insert({
      org_id: params.orgId,
      finding_id: params.findingId,
      event_type: params.eventType,
      previous_state: params.previousState || null,
      new_state: params.newState,
      actor_type: params.actorType || 'system',
      actor_id: params.actorId || null,
      details: params.details || {},
    });
  } catch {
    // Non-blocking audit history
  }
}
