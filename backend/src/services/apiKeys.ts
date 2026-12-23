import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase';

const API_KEY_PREFIX = 'sq_live_';

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function generateRawApiKey(): { rawKey: string; keyPrefix: string; keyHash: string } {
  const random = crypto.randomBytes(24).toString('base64url');
  const rawKey = `${API_KEY_PREFIX}${random}`;
  const keyPrefix = `${rawKey.slice(0, 14)}...`;
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export const SUPPORTED_API_SCOPES = [
  'findings:read',
  'scans:read',
  'accounts:read',
  'events:read',
] as const;

export type ApiKeyScope = (typeof SUPPORTED_API_SCOPES)[number];

export async function createApiKey(params: {
  orgId: string;
  name: string;
  createdBy: string;
  scopes?: ApiKeyScope[];
  expiresInDays?: number;
}): Promise<{
  id: string;
  name: string;
  keyPrefix: string;
  rawKey: string;
  scopes: string[];
  expiresAt: string | null;
  createdAt: string;
}> {
  const { rawKey, keyPrefix, keyHash } = generateRawApiKey();
  const scopes = params.scopes && params.scopes.length > 0 ? params.scopes : [...SUPPORTED_API_SCOPES];
  const expiresAt =
    params.expiresInDays && params.expiresInDays > 0
      ? new Date(Date.now() + params.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('api_keys')
    .insert({
      org_id: params.orgId,
      name: params.name,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      created_by: params.createdBy,
      scopes,
      expires_at: expiresAt,
    })
    .select('id, name, key_prefix, scopes, expires_at, created_at')
    .single();

  if (error || !data) {
    throw new Error('Failed to store API key.');
  }

  return {
    id: data.id,
    name: data.name,
    keyPrefix: data.key_prefix,
    rawKey,
    scopes: Array.isArray(data.scopes) ? data.scopes : scopes,
    expiresAt: data.expires_at ?? expiresAt,
    createdAt: data.created_at,
  };
}

export async function verifyApiKey(rawKey: string): Promise<{
  keyId: string;
  orgId: string;
  orgName: string;
  planTier: 'seed' | 'scale';
  scopes: string[];
  trialEndsAt: string | null;
  trialStatus: string | null;
  subscriptionStatus: string | null;
} | null> {
  if (!rawKey || !rawKey.startsWith(API_KEY_PREFIX)) return null;
  const keyHash = hashApiKey(rawKey);
  const admin = getSupabaseAdmin();

  const { data, error } = await admin
    .from('api_keys')
    .select(
      'id, org_id, revoked_at, expires_at, scopes, organizations(id, name, plan_tier, trial_ends_at, trial_status, subscription_status)'
    )
    .eq('key_hash', keyHash)
    .is('revoked_at', null)
    .single();

  if (error || !data || !data.organizations) return null;

  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
    return null;
  }

  const org = Array.isArray(data.organizations) ? data.organizations[0] : data.organizations;
  if (!org) return null;

  // Touch last_used_at asynchronously (non-blocking)
  void admin
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', data.id);

  return {
    keyId: data.id,
    orgId: org.id,
    orgName: org.name,
    planTier: org.plan_tier === 'scale' ? 'scale' : 'seed',
    scopes: Array.isArray(data.scopes) ? data.scopes : [...SUPPORTED_API_SCOPES],
    trialEndsAt: org.trial_ends_at ?? null,
    trialStatus: org.trial_status ?? null,
    subscriptionStatus: org.subscription_status ?? null,
  };
}
