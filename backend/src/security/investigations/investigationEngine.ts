import { getSupabaseAdmin } from '../../config/supabase';
import { SEED_TOP_10_RULES, type RuleId } from '../../models/Finding';

export interface AttackPathStory {
  id: string;
  title: string;
  steps: [string, string, string];
  breakingFix: string;
  severity: 'CRITICAL' | 'HIGH';
  evidenceSource: 'observed_findings';
}

export interface InvestigationSummary {
  id: string;
  title: string;
  summary: string;
  riskClassification: 'VERIFIED_EXPOSURE' | 'CONTEXTUAL' | 'POTENTIAL_PATH';
  primaryRuleId: string;
  resourceArn: string;
  evidence: Record<string, unknown>;
}

/**
 * Builds plain-English 3-step attack path stories strictly from observed failing findings.
 * Never fabricates findings or assumes uncollected resources.
 */
export function deriveAttackPathStoriesFromFindings(
  findings: Array<{ id: string; rule_id: string; resource_arn: string; region: string }>
): AttackPathStory[] {
  const byRule = new Map<string, Array<{ id: string; resource_arn: string; region: string }>>();
  for (const f of findings) {
    const list = byRule.get(f.rule_id) || [];
    list.push(f);
    byRule.set(f.rule_id, list);
  }

  const stories: AttackPathStory[] = [];
  const openSg = byRule.get('EC2-01')?.[0];
  const adminNoMfa = byRule.get('IAM-02')?.[0];
  const publicRds = byRule.get('RDS-01')?.[0];
  const publicS3 = byRule.get('S3-01')?.[0];
  const unencryptedS3 = byRule.get('S3-02')?.[0];
  const noCloudTrail = byRule.get('LOG-01')?.[0];

  if (openSg && (publicRds || adminNoMfa)) {
    stories.push({
      id: `story-net-${openSg.id}`,
      title: 'Exposed Network Entry + High-Privilege or Data Target',
      steps: [
        `1. Internet-open Security Group (${openSg.resource_arn}) exposes sensitive admin/DB ports in ${openSg.region}.`,
        adminNoMfa
          ? `2. Admin IAM user (${adminNoMfa.resource_arn}) lacks MFA protection.`
          : `2. Public RDS database (${publicRds!.resource_arn}) is reachable externally.`,
        '3. Combined exposure increases unauthorized access risk across production workloads.',
      ],
      breakingFix: `Restrict 0.0.0.0/0 ingress on ${openSg.resource_arn} (EC2-01) first to break external reachability.`,
      severity: 'CRITICAL',
      evidenceSource: 'observed_findings',
    });
  }

  if (publicS3 && unencryptedS3) {
    stories.push({
      id: `story-s3-${publicS3.id}`,
      title: 'Public S3 Bucket Without Default Encryption',
      steps: [
        `1. S3 Block Public Access is disabled (${publicS3.resource_arn}).`,
        `2. Default server-side encryption is missing (${unencryptedS3.resource_arn}).`,
        '3. Stored objects face unencrypted public exposure risk.',
      ],
      breakingFix: `Enable S3 Block Public Access on ${publicS3.resource_arn} (S3-01) to close public exposure immediately.`,
      severity: 'CRITICAL',
      evidenceSource: 'observed_findings',
    });
  }

  if (noCloudTrail && (adminNoMfa || openSg || publicS3)) {
    const primary = adminNoMfa || openSg || publicS3!;
    stories.push({
      id: `story-log-${noCloudTrail.id}`,
      title: 'Active Exposure Without Multi-Region CloudTrail Visibility',
      steps: [
        `1. Active security gap detected (${primary.resource_arn}).`,
        `2. Multi-region CloudTrail logging is inactive or incomplete (${noCloudTrail.resource_arn}).`,
        '3. Unauthorized changes or access attempts may go unrecorded across regions.',
      ],
      breakingFix: `Enable multi-region CloudTrail logging (${noCloudTrail.resource_arn}) alongside fixing ${primary.resource_arn}.`,
      severity: 'HIGH',
      evidenceSource: 'observed_findings',
    });
  }

  return stories;
}

export async function buildContextualInvestigations(orgId: string): Promise<{
  investigations: InvestigationSummary[];
  attackPathStories: AttackPathStory[];
}> {
  const admin = getSupabaseAdmin();

  const { data: accounts } = await admin
    .from('aws_accounts')
    .select('id, alias')
    .eq('org_id', orgId);

  if (!accounts || accounts.length === 0) {
    return { investigations: [], attackPathStories: [] };
  }
  const accountIds = accounts.map((a) => a.id);

  const [{ data: findings }, { data: assets }, { data: relationships }] = await Promise.all([
    admin
      .from('findings')
      .select('id, aws_account_id, rule_id, resource_arn, region, status, raw_config')
      .in('aws_account_id', accountIds)
      .eq('status', 'FAIL'),
    admin
      .from('cloud_assets')
      .select('id, resource_type, resource_id, resource_name, exposure_status')
      .eq('org_id', orgId)
      .eq('status', 'active'),
    admin
      .from('asset_relationships')
      .select('source_asset_id, target_asset_id, relationship_type, confidence')
      .eq('org_id', orgId),
  ]);

  const assetByResourceId = new Map((assets || []).map((a) => [a.resource_id, a]));
  const relList = relationships || [];
  const investigations: InvestigationSummary[] = [];

  for (const f of findings || []) {
    const rule = SEED_TOP_10_RULES[f.rule_id as RuleId];
    if (!rule) continue;

    const matchedAsset = assetByResourceId.get(f.resource_arn);
    const linkedRels = matchedAsset
      ? relList.filter(
          (r) => r.source_asset_id === matchedAsset.id || r.target_asset_id === matchedAsset.id
        )
      : [];

    const isPublicExposure =
      matchedAsset?.exposure_status === 'public' ||
      f.rule_id === 'S3-01' ||
      f.rule_id === 'EC2-01' ||
      f.rule_id === 'RDS-01';

    investigations.push({
      id: f.id,
      title: `${rule.id}: ${rule.title}`,
      summary: isPublicExposure
        ? `Observed internet-reachable or public configuration on ${f.resource_arn} (${f.region}). Direct exposure confirmed from collected AWS configuration.`
        : `Configuration weakness observed on ${f.resource_arn} (${f.region}) with ${linkedRels.length} verified resource relationship(s).`,
      riskClassification: isPublicExposure
        ? 'VERIFIED_EXPOSURE'
        : linkedRels.length > 0
          ? 'CONTEXTUAL'
          : 'POTENTIAL_PATH',
      primaryRuleId: f.rule_id,
      resourceArn: f.resource_arn,
      evidence: {
        region: f.region,
        exposureStatus: matchedAsset?.exposure_status || 'unknown',
        verifiedRelationships: linkedRels.length,
        rawConfig: f.raw_config || {},
      },
    });
  }

  return {
    investigations,
    attackPathStories: deriveAttackPathStoriesFromFindings(findings || []),
  };
}
