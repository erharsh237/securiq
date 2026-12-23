import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import type { FindingItem } from '../components/FindingsTable';
import FixDrawer from '../components/FixDrawer';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface FindingsResponse {
  planTier: 'seed' | 'scale';
  account?: { id: string; alias: string; aws_account_id: string };
  criticalBlockers: FindingItem[];
  complianceGaps: FindingItem[];
  passingControls: FindingItem[];
}

const RECOMMENDATION_META: Record<
  string,
  { risk: string; action: string; benchmark: string; complexity: string }
> = {
  'IAM-01': {
    risk: 'Root account compromise grants unrestricted control over the entire AWS organization.',
    action: 'Enable hardware/virtual MFA on root and delete all root access keys.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.1',
    complexity: 'Low (5 min)',
  },
  'IAM-02': {
    risk: 'Admin IAM users without MFA are vulnerable to credential-stuffing and phishing.',
    action: 'Enforce MFA on all AdministratorAccess users or migrate to IAM Identity Center.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.1',
    complexity: 'Low (10 min)',
  },
  'IAM-03': {
    risk: 'Stale access keys (>90 days) increase blast radius from leaked CI/developer credentials.',
    action: 'Rotate or deactivate unused IAM access keys.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.2',
    complexity: 'Low (10 min)',
  },
  'S3-01': {
    risk: 'Public S3 buckets expose customer or internal data directly to the internet.',
    action: 'Enable all 4 Block Public Access settings at account and bucket level.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.1',
    complexity: 'Low (5 min)',
  },
  'S3-02': {
    risk: 'Unencrypted S3 buckets fail data-at-rest protection clauses in enterprise reviews.',
    action: 'Enable default server-side encryption (SSE-S3 or KMS) on every bucket.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.7',
    complexity: 'Low (5 min)',
  },
  'EC2-01': {
    risk: 'Ports 22, 3389, 5432, or 3306 open to 0.0.0.0/0 allow automated brute-force and exploit scans.',
    action: 'Restrict security group ingress to trusted VPC/VPN CIDRs or use SSM Session Manager.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.6',
    complexity: 'Medium (15 min)',
  },
  'EC2-02': {
    risk: 'Unencrypted EBS volumes violate SOC 2 CC6.7 encryption controls.',
    action: 'Enable EBS default encryption per active AWS region.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.7',
    complexity: 'Low (5 min)',
  },
  'RDS-01': {
    risk: 'Publicly accessible RDS instances expose databases directly to external attackers.',
    action: 'Disable PubliclyAccessible and move DB subnet groups to private subnets.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC6.6',
    complexity: 'Medium (20 min)',
  },
  'RDS-02': {
    risk: 'Missing automated backups or KMS encryption risks data loss and compliance failure.',
    action: 'Enable automated backups (>=7 days) and KMS encryption at rest.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 A1.2',
    complexity: 'Medium (15 min)',
  },
  'LOG-01': {
    risk: 'Without multi-region CloudTrail, security incidents cannot be investigated forensically.',
    action: 'Enable a multi-region CloudTrail trail logging management events to S3.',
    benchmark: 'CIS AWS v7.1.0 · SOC 2 CC7.2',
    complexity: 'Low (10 min)',
  },
};

const SEV_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function RecommendationsPage() {
  const { accessToken, activeOrg } = useAuth();
  const [data, setData] = useState<FindingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);

  const load = async () => {
    if (!accessToken || !activeOrg) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<FindingsResponse>('/api/findings', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [accessToken, activeOrg?.id]);

  const openItems = [...(data?.criticalBlockers || []), ...(data?.complianceGaps || [])].sort(
    (a, b) => (SEV_ORDER[a.severity] ?? 9) - (SEV_ORDER[b.severity] ?? 9)
  );

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-dash-header">
          <div>
            <h1>Security Recommendations</h1>
            <p className="sq-muted">
              Prioritized remediation actions derived from your live AWS assessment findings.
            </p>
          </div>
          <Link to="/dashboard/findings" className="sq-btn-ghost">
            View All Findings
          </Link>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="sq-card" style={{ padding: '2rem' }}>
            <p className="sq-muted">Loading recommendations…</p>
          </div>
        ) : openItems.length === 0 ? (
          <div className="sq-card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.5rem' }}>
              <CheckCircle2 size={20} color="#34d399" />
              <h2 style={{ margin: 0 }}>
                {data?.account ? 'No open recommendations' : 'No assessment data yet'}
              </h2>
            </div>
            <p className="sq-muted">
              {data?.account
                ? 'All assessed controls are currently passing. Run a new assessment anytime to re-verify.'
                : 'Connect an AWS account and run an assessment to generate prioritized remediation recommendations.'}
            </p>
            {!data?.account && (
              <Link to="/dashboard/accounts" className="sq-btn-primary" style={{ marginTop: '0.75rem' }}>
                Connect AWS Account
              </Link>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
            {openItems.map((item) => {
              const meta = RECOMMENDATION_META[item.ruleId];
              return (
                <article key={item.id} className="sq-bento-card" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span className="sq-mono" style={{ fontSize: '0.75rem', color: '#60a5fa' }}>
                        {item.ruleId} · {item.service}
                      </span>
                      <span className={`sq-badge sq-badge-${item.severity.toLowerCase()}`}>{item.severity}</span>
                    </div>
                    <h3 style={{ margin: '0 0 6px', fontSize: '0.96rem', color: '#e6f1ff' }}>
                      {item.title}
                    </h3>
                    <p className="sq-muted" style={{ margin: '0 0 10px', fontSize: '0.82rem', lineHeight: 1.5 }}>
                      {meta?.risk || 'Resolve this misconfiguration to reduce exposure and improve your Securiq Score.'}
                    </p>
                    <div className="sq-bento-list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px', padding: '10px 12px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#8892b0', fontWeight: 600 }}>RECOMMENDED ACTION</span>
                      <span style={{ fontSize: '0.8rem', color: '#e6f1ff' }}>
                        {meta?.action || 'Inspect remediation steps in Fix Drawer.'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#8892b0' }}>
                      <span>{meta?.benchmark || 'CIS AWS v7.1.0'}</span>
                      <span>{meta?.complexity || 'Standard'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid rgba(136,146,176,0.14)' }}>
                    <span className="sq-mono" style={{ fontSize: '0.72rem', color: '#8892b0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                      <ShieldAlert size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      {item.resourceArn}
                    </span>
                    <button
                      type="button"
                      className="sq-btn-primary"
                      style={{ padding: '7px 12px', fontSize: '0.78rem' }}
                      onClick={() => setSelectedFinding(item)}
                    >
                      Remediate <ArrowRight size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <FixDrawer
        finding={selectedFinding}
        accessToken={accessToken}
        orgId={activeOrg?.id || null}
        onClose={() => setSelectedFinding(null)}
        onVerified={load}
      />
    </div>
  );
}
