import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase';

export const SUPPORTED_WEBHOOK_EVENTS = [
  'finding.created',
  'finding.updated',
  'finding.resolved',
  'scan.completed',
  'scan.failed',
  'monitoring.interrupted',
] as const;

export type WebhookEventType = (typeof SUPPORTED_WEBHOOK_EVENTS)[number];

export function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.internal') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function generateWebhookSecret(): { rawSecret: string; secretHash: string } {
  const rawSecret = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
  const secretHash = crypto.createHash('sha256').update(rawSecret).digest('hex');
  return { rawSecret, secretHash };
}

export function signWebhookPayload(payload: string, secretHash: string, timestamp: string): string {
  return crypto
    .createHmac('sha256', secretHash)
    .update(`${timestamp}.${payload}`)
    .digest('hex');
}

export async function emitSecurityEventAndWebhooks(params: {
  orgId: string;
  awsAccountId?: string | null;
  eventType: WebhookEventType;
  severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  payload: Record<string, unknown>;
  title?: string;
  body?: string;
}): Promise<void> {
  try {
    const admin = getSupabaseAdmin();

    // 1. Persist security event (Scale automated event feed)
    await admin.from('security_events').insert({
      org_id: params.orgId,
      aws_account_id: params.awsAccountId ?? null,
      event_type: params.eventType,
      severity: params.severity || 'INFO',
      payload: params.payload,
    });

    // 2. Persist in-app notification if title & body provided
    if (params.title && params.body) {
      await admin.from('notifications').insert({
        org_id: params.orgId,
        channel: 'in_app',
        event_type: params.eventType,
        title: params.title,
        body: params.body,
        delivery_status: 'delivered',
      });
    }

    // 3. Deliver to matching active HTTPS webhooks
    const { data: endpoints } = await admin
      .from('webhook_endpoints')
      .select('id, url, secret_hash, events, active')
      .eq('org_id', params.orgId)
      .eq('active', true);

    if (!endpoints || endpoints.length === 0) return;

    const envelope = JSON.stringify({
      id: crypto.randomUUID(),
      type: params.eventType,
      createdAt: new Date().toISOString(),
      orgId: params.orgId,
      data: params.payload,
    });
    const timestamp = Math.floor(Date.now() / 1000).toString();

    for (const ep of endpoints) {
      const subscribed = Array.isArray(ep.events) ? ep.events : [];
      if (!subscribed.includes(params.eventType) && !subscribed.includes('*')) continue;
      if (!isSafeWebhookUrl(ep.url)) continue;

      const sig = signWebhookPayload(envelope, ep.secret_hash, timestamp);
      let statusCode: number | null = null;
      let success = false;
      let summary = '';

      try {
        const resp = await fetch(ep.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Securiq-Event': params.eventType,
            'X-Securiq-Timestamp': timestamp,
            'X-Securiq-Signature': `t=${timestamp},v1=${sig}`,
          },
          body: envelope,
          signal: AbortSignal.timeout(5000),
        });
        statusCode = resp.status;
        success = resp.ok;
        summary = resp.ok ? 'Delivered' : `HTTP ${resp.status}`;
      } catch (err) {
        summary = err instanceof Error ? err.message.slice(0, 140) : 'Delivery timeout';
      }

      await admin.from('webhook_deliveries').insert({
        org_id: params.orgId,
        webhook_id: ep.id,
        event_type: params.eventType,
        status_code: statusCode,
        success,
        attempt: 1,
        response_summary: summary,
      });
    }
  } catch {
    // Non-fatal event/webhook emission failure
  }
}
