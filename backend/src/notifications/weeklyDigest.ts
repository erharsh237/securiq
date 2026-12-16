import { getSupabaseAdmin } from '../config/supabase';

export interface WeeklyDigestPayload {
  organizationName: string;
  currentScore: number | null;
  scoreDelta: number | null;
  verifiedFixesThisWeek: number;
  openCriticalCount: number;
  summaryText: string;
}

export async function buildWeeklyFounderDigest(orgId: string): Promise<WeeklyDigestPayload | null> {
  const admin = getSupabaseAdmin();
  const { data: org } = await admin
    .from('organizations')
    .select('id, name, slack_webhook_url')
    .eq('id', orgId)
    .single();

  if (!org) return null;

  const { data: accounts } = await admin
    .from('aws_accounts')
    .select('id')
    .eq('org_id', orgId);

  const accountIds = (accounts || []).map((a) => a.id);
  if (accountIds.length === 0) {
    return {
      organizationName: org.name,
      currentScore: null,
      scoreDelta: null,
      verifiedFixesThisWeek: 0,
      openCriticalCount: 0,
      summaryText: `${org.name}: Connect an AWS account to start receiving weekly security digests.`,
    };
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [{ data: scans }, { data: resolvedRecent }, { data: openCriticals }] = await Promise.all([
    admin
      .from('scan_runs')
      .select('securiq_score, completed_at')
      .in('aws_account_id', accountIds)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(2),
    admin
      .from('findings')
      .select('id')
      .in('aws_account_id', accountIds)
      .eq('status', 'PASS')
      .gte('resolved_at', sevenDaysAgo),
    admin
      .from('findings')
      .select('id, rule_id')
      .in('aws_account_id', accountIds)
      .eq('status', 'FAIL')
      .in('rule_id', ['IAM-01', 'IAM-02', 'S3-01', 'EC2-01', 'RDS-01']),
  ]);

  const currentScore = scans?.[0]?.securiq_score ?? null;
  const prevScore = scans?.[1]?.securiq_score ?? null;
  const scoreDelta =
    currentScore !== null && prevScore !== null ? currentScore - prevScore : null;
  const verifiedFixesThisWeek = resolvedRecent?.length ?? 0;
  const openCriticalCount = openCriticals?.length ?? 0;

  const deltaStr =
    scoreDelta === null ? '' : scoreDelta >= 0 ? ` (+${scoreDelta})` : ` (${scoreDelta})`;
  const summaryText =
    currentScore === null
      ? `${org.name}: No completed scans yet.`
      : `Score: ${currentScore}/100${deltaStr}. ${verifiedFixesThisWeek} fix(es) verified this week, ${openCriticalCount} open critical risk(s).`;

  return {
    organizationName: org.name,
    currentScore,
    scoreDelta,
    verifiedFixesThisWeek,
    openCriticalCount,
    summaryText,
  };
}
