import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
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

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^::ffff:/, '');
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (version === 6) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA
    if (ip.startsWith('fe80:') || ip.startsWith('ff')) return true; // link-local / multicast
    return false;
  }
  return true;
}

export function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host.endsWith('.internal') ||
      host.endsWith('.local') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    if (net.isIP(host) && isPrivateOrReservedIp(host)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves DNS right before outbound fetch to defeat DNS rebinding, hex/IPv6-mapped loopback, and redirect SSRF.
 */
export async function assertSafePublicDestination(rawUrl: string): Promise<URL> {
  if (!isSafeWebhookUrl(rawUrl)) {
    throw new Error('Blocked unsafe webhook URL.');
  }
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!net.isIP(host)) {
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) {
      throw new Error('Webhook hostname did not resolve.');
    }
    for (const addr of resolved) {
      if (isPrivateOrReservedIp(addr.address)) {
        throw new Error('Webhook destination resolved to a private or reserved IP.');
      }
    }
  }
  return parsed;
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
      let attempts = 0;
      const deliveryId = crypto.randomUUID();

      for (let attempt = 1; attempt <= 3; attempt++) {
        attempts = attempt;
        try {
          await assertSafePublicDestination(ep.url);
          const resp = await fetch(ep.url, {
            method: 'POST',
            redirect: 'manual',
            headers: {
              'Content-Type': 'application/json',
              'X-Securiq-Delivery': deliveryId,
              'X-Securiq-Event': params.eventType,
              'X-Securiq-Timestamp': timestamp,
              'X-Securiq-Signature': `t=${timestamp},v1=${sig}`,
            },
            body: envelope,
            signal: AbortSignal.timeout(5000),
          });
          statusCode = resp.status;
          if (resp.status >= 300 && resp.status < 400) {
            summary = `Blocked redirect (HTTP ${resp.status})`;
            break;
          }
          success = resp.ok;
          summary = resp.ok ? 'Delivered' : `HTTP ${resp.status}`;
          if (success || resp.status < 500) break;
        } catch (err) {
          summary = err instanceof Error ? err.message.slice(0, 140) : 'Delivery timeout';
          if (summary.startsWith('Blocked') || summary.includes('private or reserved')) break;
        }
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, attempt * 350));
        }
      }

      await admin.from('webhook_deliveries').insert({
        org_id: params.orgId,
        webhook_id: ep.id,
        delivery_id: deliveryId,
        event_type: params.eventType,
        status_code: statusCode,
        success,
        attempt: attempts,
        response_summary: summary,
      });
    }
  } catch {
    // Non-fatal event/webhook emission failure
  }
}
