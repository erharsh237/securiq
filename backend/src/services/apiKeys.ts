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

export async function createApiKey(params: {
  orgId: string;
  name: string;
  createdBy: string;
}): Promise<{
  id: string;
  name: string;
  keyPrefix: string;
  rawKey: string;
  createdAt: string;
}> {
  const { rawKey, keyPrefix, keyHash } = generateRawApiKey();
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('api_keys')
    .insert({
      org_id: params.orgId,
      name: params.name,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      created_by: params.createdBy,
    })
    .select('id, name, key_prefix, created_at')
    .single();

  if (error || !data) {
    throw new Error('Failed to store API key.');
  }

  return {
    id: data.id,
    name: data.name,
    keyPrefix: data.key_prefix,
    rawKey,
    createdAt: data.created_at,
  };
}

export async function verifyApiKey(rawKey: string): Promise<{
  keyId: string;
  orgId: string;
  orgName: string;
  planTier: 'seed' | 'scale';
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
      'id, org_id, revoked_at, organizations(id, name, plan_tier, trial_ends_at, trial_status, subscription_status)'
    )
    .eq('key_hash', keyHash)
    .is('revoked_at', null)
    .single();

  if (error || !data || !data.organizations) return null;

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
    trialEndsAt: org.trial_ends_at ?? null,
    trialStatus: org.trial_status ?? null,
    subscriptionStatus: org.subscription_status ?? null,
  };
}
