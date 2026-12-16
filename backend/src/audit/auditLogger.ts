import { getSupabaseAdmin } from '../config/supabase';

const SENSITIVE_KEY_PATTERN = /(secret|token|password|credential|external_?id|access_?key)/i;

function sanitizeMetadata(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = '[REDACTED]';
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function recordAuditLog(params: {
  orgId: string;
  actorUserId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = getSupabaseAdmin();
    await admin.from('audit_logs').insert({
      org_id: params.orgId,
      actor_user_id: params.actorUserId || null,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId || null,
      metadata: sanitizeMetadata(params.metadata || {}),
    });
  } catch {
    // Audit log persistence should not crash primary user flows
  }
}
