import { getSupabaseAdmin } from '../config/supabase';
import type { NormalizedAsset, NormalizedRelationship } from '../providers/core/types';

export async function persistInventorySnapshot(params: {
  orgId: string;
  awsAccountUuid: string;
  assets: NormalizedAsset[];
  relationships: NormalizedRelationship[];
}): Promise<{ assetCount: number; relationshipCount: number }> {
  const admin = getSupabaseAdmin();
  const now = new Date().toISOString();

  if (params.assets.length > 0) {
    const rows = params.assets.map((a) => ({
      org_id: params.orgId,
      aws_account_id: params.awsAccountUuid,
      provider: a.provider,
      region: a.region,
      resource_type: a.resourceType,
      resource_id: a.resourceId,
      resource_name: a.resourceName,
      exposure_status: a.exposureStatus,
      config_snapshot: a.configSnapshot,
      status: 'active',
      last_observed_at: now,
    }));

    await admin
      .from('cloud_assets')
      .upsert(rows, { onConflict: 'aws_account_id,resource_type,resource_id' });
  }

  // Load persisted asset IDs to link relationships cleanly
  const { data: persisted } = await admin
    .from('cloud_assets')
    .select('id, resource_type, resource_id')
    .eq('aws_account_id', params.awsAccountUuid)
    .eq('org_id', params.orgId);

  const idLookup = new Map<string, string>();
  for (const row of persisted || []) {
    idLookup.set(`${row.resource_type}::${row.resource_id}`, row.id);
  }

  const relRows = params.relationships
    .map((rel) => {
      const sourceId = idLookup.get(`${rel.sourceResourceType}::${rel.sourceResourceId}`);
      const targetId = idLookup.get(`${rel.targetResourceType}::${rel.targetResourceId}`);
      if (!sourceId || !targetId) return null;
      return {
        org_id: params.orgId,
        aws_account_id: params.awsAccountUuid,
        source_asset_id: sourceId,
        target_asset_id: targetId,
        relationship_type: rel.relationshipType,
        confidence: rel.confidence,
        evidence: rel.evidence,
        last_observed_at: now,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (relRows.length > 0) {
    await admin
      .from('asset_relationships')
      .upsert(relRows, { onConflict: 'source_asset_id,target_asset_id,relationship_type' });
  }

  return { assetCount: params.assets.length, relationshipCount: relRows.length };
}
