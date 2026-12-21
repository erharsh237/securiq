import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, ShieldAlert, ArrowRight } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import FindingsTable, { type FindingItem } from '../components/FindingsTable';
import FixDrawer from '../components/FixDrawer';
import ScanButton from '../components/ScanButton';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface FindingsResponse {
  planTier: 'seed' | 'scale';
  accountsCount?: number;
  account?: { id: string; alias: string; aws_account_id: string };
  securiqScore: number | null;
  lastScannedAt: string | null;
  lockedCount: number;
  criticalBlockers: FindingItem[];
  complianceGaps: FindingItem[];
  passingControls: FindingItem[];
}

interface ScanRunRow {
  id: string;
  trigger_type: string;
  status: string;
  securiq_score: number | null;
  started_at: string;
  completed_at: string | null;
}

interface AttackPathStory {
  id: string;
  title: string;
  steps: [string, string, string];
  breakingFix: string;
  severity: string;
}

interface WeeklyDigest {
  summaryText: string;
  verifiedFixesThisWeek: number;
  openCriticalCount: number;
}

interface LatestWebsiteAudit {
  id: string;
  domain: string;
  detectedPlatform: string;
  auditScore: number;
  malwareFindingsCount: number;
  malwareLocked: boolean;
  createdAt: string;
}

const BUYER_IMPACT_MAP: Record<string, string> = {
  'IAM-01': 'Enterprise buyers reject accounts without root MFA or with active root access keys.',
  'IAM-02': 'Unprotected admin accounts are a top account-takeover blocker in SOC 2 reviews.',
  'IAM-03': 'Stale IAM keys (>90 days) fail basic credential hygiene checks in questionnaires.',
  'S3-01': 'Public S3 buckets are an automatic critical blocker during vendor security audits.',
  'S3-02': 'Unencrypted S3 storage violates standard data-protection clauses.',
  'EC2-01': 'Open SSH/RDP/DB ports (0.0.0.0/0) are the #1 fast-fail finding in pen tests.',
  'EC2-02': 'Unencrypted EBS volumes trigger SOC 2 CC6.7 encryption exceptions.',
  'RDS-01': 'Publicly accessible databases are an immediate red flag for customer data reviews.',
  'RDS-02': 'Missing RDS backups/encryption fails business continuity & recovery checks.',
  'LOG-01': 'Without multi-region CloudTrail, buyers cannot verify incident forensics.',
};

const SEVERITY_RANK: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function readGuestLatestAudit(): LatestWebsiteAudit | null {
  try {
    const raw = window.localStorage.getItem('securiq_guest_website_audits_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed[0] ? parsed[0] : null;
  } catch {
    return null;
  }
}

export default function Dashboard() {
  const { accessToken, activeOrg } = useAuth();
  const [data, setData] = useState<FindingsResponse | null>(null);
  const [history, setHistory] = useState<ScanRunRow[]>([]);
  const [stories, setStories] = useState<AttackPathStory[]>([]);
  const [digest, setDigest] = useState<WeeklyDigest | null>(null);
  const [latestAudit, setLatestAudit] = useState<LatestWebsiteAudit | null>(() => readGuestLatestAudit());
  const [digestSentMsg, setDigestSentMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);

  const loadDashboard = async () => {
    if (!accessToken || !activeOrg) {
      setLatestAudit(readGuestLatestAudit());
      return;
    }
    try {
      const [findingsRes, historyRes, invRes, digestRes, webAuditRes] = await Promise.all([
        apiRequest<FindingsResponse>('/api/findings', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
        apiRequest<{ scans: ScanRunRow[] }>('/api/scan/history', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
        apiRequest<{ attackPathStories?: AttackPathStory[] }>('/api/investigations', {
          token: accessToken,
          orgId: activeOrg.id,
        }).catch(() => ({ attackPathStories: [] })),
        apiRequest<{ digest?: WeeklyDigest }>('/api/report/digest', {
          token: accessToken,
          orgId: activeOrg.id,
        }).catch(() => ({ digest: undefined })),
        apiRequest<{ audits?: LatestWebsiteAudit[] }>('/api/website-audit/history', {
          token: accessToken,
          orgId: activeOrg.id,
        }).catch(() => ({ audits: [] })),
      ]);
      setData(findingsRes);
      setHistory(historyRes.scans || []);
      setStories(invRes.attackPathStories || []);
      setDigest(digestRes.digest || null);
      if (webAuditRes.audits?.[0]) {
        setLatestAudit(webAuditRes.audits[0]);
      }
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard.');
    }
  };

  const handleSendDigest = async () => {
    if (!accessToken || !activeOrg) return;
    setDigestSentMsg('');
    try {
      await apiRequest('/api/report/digest/send', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
      });
      setDigestSentMsg('Weekly Founder Digest sent to Slack.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send digest.');
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [accessToken, activeOrg?.id]);

  const handleRunScan = async () => {
    if (!data?.account?.id || !accessToken || !activeOrg) return;
    setScanning(true);
    setError('');
    try {
      await apiRequest('/api/scan', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { awsAccountId: data.account.id },
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Scan failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />

      <main className="sq-main">
        <div className="sq-dash-header">
          <div>
            <h1>
              {data?.planTier === 'scale'
                ? `${activeOrg?.name || 'Securiq'} Security Command Center`
                : `${activeOrg?.name || 'Securiq'} Security Overview`}
            </h1>
            <p className="sq-muted">
              {data?.account
                ? `${data.account.alias} · AWS Accounts: ${data.accountsCount ?? 1}/${data.planTier === 'scale' ? 5 : 3} · ${data.planTier.toUpperCase()} PLAN`
                : `Connect an AWS account to start assessing · ${(data?.planTier || activeOrg?.plan_tier || 'seed').toUpperCase()} PLAN`}
            </p>
          </div>

          <div className="sq-dash-actions">
            {data?.account ? (
              <ScanButton
                loading={scanning}
                onClick={handleRunScan}
              />
            ) : (
              <Link to="/connect" className="sq-btn-primary">Connect AWS</Link>
            )}
          </div>
        </div>

        {activeOrg?.subscription_status === 'trialing' && activeOrg?.trial_ends_at && (
          <div className="sq-alert sq-alert-warn">
            <Clock size={16} />
            <span>
              <strong>
                {Math.max(
                  0,
                  Math.ceil((new Date(activeOrg.trial_ends_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
                )}{' '}
                days left
              </strong>{' '}
              in your 7-day {activeOrg.plan_tier.toUpperCase()} free trial.
            </span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Manage Plan
            </Link>
          </div>
        )}

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Score Overview */}
        <section className="sq-score-grid">
          <div className="sq-card sq-score-card">
            <span className="sq-label">Securiq Score</span>
            <div className="sq-score-value">
              {data?.securiqScore !== null && data?.securiqScore !== undefined
                ? `${data.securiqScore}`
                : '—'}
              <span className="sq-score-denom">/100</span>
            </div>
            <span className="sq-muted sq-small">
              <Clock size={13} />{' '}
              {data?.lastScannedAt
                ? `Last scanned ${new Date(data.lastScannedAt).toLocaleString()}`
                : 'Not scanned yet'}
            </span>
          </div>

          <div className="sq-card">
            <span className="sq-label">Critical Blockers</span>
            <div className="sq-metric sq-metric-red">{data?.criticalBlockers.length ?? 0}</div>
          </div>

          <div className="sq-card">
            <span className="sq-label">Compliance Gaps</span>
            <div className="sq-metric sq-metric-amber">{data?.complianceGaps.length ?? 0}</div>
          </div>

          <div className="sq-card">
            <span className="sq-label">Passing Controls</span>
            <div className="sq-metric sq-metric-green">{data?.passingControls.length ?? 0}</div>
          </div>
        </section>

        {(() => {
          const allOpen = [
            ...(data?.criticalBlockers || []),
            ...(data?.complianceGaps || []),
          ];
          const topThree = [...allOpen]
            .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9))
            .slice(0, 3);
          if (topThree.length === 0) return null;
          return (
            <section className="sq-card" aria-label="Fix these first priority queue">
              <div className="sq-page-head-row" style={{ marginBottom: '0.75rem' }}>
                <div>
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                    <ShieldAlert size={18} />
                    <span>Top 3 — Fix These First</span>
                  </h2>
                  <p className="sq-muted sq-small" style={{ marginTop: '0.25rem' }}>
                    Showing top {topThree.length} of {allOpen.length} open finding{allOpen.length === 1 ? '' : 's'} ranked by buyer &amp; breach impact.
                  </p>
                </div>
                <Link to="/findings" className="sq-btn-ghost">View all findings</Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                {topThree.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      borderRadius: '0.75rem',
                      padding: '0.9rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="sq-mono sq-small">#{idx + 1} · {item.ruleId}</span>
                        <span className="sq-badge sq-small">{item.severity}</span>
                      </div>
                      <div style={{ fontWeight: 600, marginTop: '0.35rem', fontSize: '0.92rem' }}>{item.title}</div>
                      <p className="sq-muted sq-small" style={{ marginTop: '0.35rem', lineHeight: 1.45 }}>
                        {BUYER_IMPACT_MAP[item.ruleId] || 'Resolve and verify this finding to improve your Securiq Score.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="sq-btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() => setSelectedFinding(item)}
                    >
                      <span>Fix &amp; Verify</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {data?.planTier === 'seed' && (
          <section className="sq-connect-grid">
            <div className="sq-card">
              <h2>Manual Security Assessments</h2>
              <p className="sq-muted">Your AWS infrastructure is assessed when you initiate a manual scan.</p>
              <p className="sq-muted">Up to 3 AWS accounts supported. Automated scanning, alerts, API keys, and webhooks require Scale.</p>
            </div>
            <div className="sq-card">
              <h2>Upgrade for Automation</h2>
              <div className="sq-row" style={{ gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                <Link to="/reports" className="sq-btn-ghost">Export Security PDF</Link>
                <Link to="/billing" className="sq-btn-primary">Upgrade to Scale ($399/mo)</Link>
              </div>
            </div>
          </section>
        )}

        {data?.planTier === 'scale' && (
          <section className="sq-connect-grid">
            <div className="sq-card">
              <h2>Automated Monitoring &amp; Alerts</h2>
              <p className="sq-muted">
                Scheduled automated threat detection active for up to 5 AWS accounts with Slack, email, and in-app security event notifications.
              </p>
              <div className="sq-row" style={{ gap: '0.75rem', marginTop: '0.75rem' }}>
                <Link to="/monitoring" className="sq-btn-primary">Monitoring Health</Link>
                <Link to="/notifications" className="sq-btn-ghost">Notifications</Link>
              </div>
            </div>
            <div className="sq-card">
              <h2>API Keys &amp; Webhooks</h2>
              <p className="sq-muted">
                Query findings, accounts, and scores via <code className="sq-mono">/api/v1/*</code> or receive signed HTTPS webhook events.
              </p>
              <div className="sq-row" style={{ gap: '0.75rem', marginTop: '0.75rem' }}>
                <Link to="/integrations/api" className="sq-btn-primary">Manage API &amp; Webhooks</Link>
                <Link to="/integrations/slack" className="sq-btn-ghost">Slack Alerts</Link>
              </div>
            </div>
          </section>
        )}

        {latestAudit && (
          <section className="sq-card">
            <div className="sq-page-head-row">
              <div>
                <h2>Latest Website Security Audit</h2>
                <p className="sq-muted" style={{ marginTop: '0.25rem' }}>
                  {latestAudit.domain} ({latestAudit.detectedPlatform}) · Health Score:{' '}
                  <strong>{latestAudit.auditScore}/100</strong> · Malware/Skimmer Indicators:{' '}
                  <strong>{latestAudit.malwareFindingsCount}</strong>
                  {latestAudit.malwareLocked ? ' (Locked — Seed+)' : ''}
                </p>
              </div>
              <Link to="/scan" className="sq-btn-primary">
                View Security Scan
              </Link>
            </div>
          </section>
        )}

        {/* Weekly Founder Digest & Attack Path Stories */}
        {digest && (
          <section className="sq-card">
            <div className="sq-page-head-row">
              <div>
                <h2>Weekly Founder Digest</h2>
                <p className="sq-muted" style={{ marginTop: '0.25rem' }}>{digest.summaryText}</p>
              </div>
              {data?.planTier !== 'free' && (
                <button type="button" className="sq-btn-ghost" onClick={handleSendDigest}>
                  Send Digest to Slack
                </button>
              )}
            </div>
            {digestSentMsg && <p style={{ color: '#6ee7b7', fontSize: '0.85rem', marginTop: '0.5rem' }}>{digestSentMsg}</p>}
          </section>
        )}

        {stories.length > 0 && (
          <section className="sq-card">
            <h2>Attack Path Stories (Observed Findings)</h2>
            <div className="sq-form-stack" style={{ marginTop: '0.75rem' }}>
              {stories.map((story) => (
                <div key={story.id} className="sq-ext-box">
                  <div style={{ fontWeight: 600, marginBottom: '0.35rem' }}>
                    [{story.severity}] {story.title}
                  </div>
                  {story.steps.map((step) => (
                    <div key={step} className="sq-muted" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
                      {step}
                    </div>
                  ))}
                  <div style={{ color: '#fb923c', fontSize: '0.84rem', marginTop: '0.4rem' }}>
                    Recommended break point: {story.breakingFix}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Grouped Buckets */}
        <section className="sq-card">
          <h2>Critical Blockers</h2>
          <FindingsTable
            items={data?.criticalBlockers || []}
            emptyText="No Critical Blockers detected."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>

        <section className="sq-card">
          <h2>Compliance Gaps</h2>
          <FindingsTable
            items={data?.complianceGaps || []}
            emptyText="No High/Medium compliance gaps detected."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>

        <section className="sq-card">
          <h2>Passing Controls</h2>
          <FindingsTable
            items={data?.passingControls || []}
            emptyText="Run a scan to inspect passing controls."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>

        {/* Scan History */}
        <section className="sq-card">
          <h2>Scan History</h2>
          {history.length === 0 ? (
            <p className="sq-muted">No scans recorded yet.</p>
          ) : (
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Started</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th>Securiq Score</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((s) => (
                    <tr key={s.id}>
                      <td>{new Date(s.started_at).toLocaleString()}</td>
                      <td>{s.trigger_type}</td>
                      <td>{s.status}</td>
                      <td className="sq-mono">{s.securiq_score ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <FixDrawer
        finding={selectedFinding}
        accessToken={accessToken}
        orgId={activeOrg?.id || null}
        onClose={() => setSelectedFinding(null)}
        onVerified={loadDashboard}
      />
    </div>
  );
}
