import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, Lock } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import FindingsTable, { type FindingItem } from '../components/FindingsTable';
import FixDrawer from '../components/FixDrawer';
import ScanButton from '../components/ScanButton';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface FindingsResponse {
  planTier: 'free' | 'seed' | 'scale';
  accountsCount?: number;
  account?: { id: string; alias: string; aws_account_id: string };
  securiqScore: number | null;
  lastScannedAt: string | null;
  freeCooldownUntil?: string | null;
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

export default function Dashboard() {
  const { accessToken, activeOrg } = useAuth();
  const [data, setData] = useState<FindingsResponse | null>(null);
  const [history, setHistory] = useState<ScanRunRow[]>([]);
  const [stories, setStories] = useState<AttackPathStory[]>([]);
  const [digest, setDigest] = useState<WeeklyDigest | null>(null);
  const [digestSentMsg, setDigestSentMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);

  const loadDashboard = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const [findingsRes, historyRes, invRes, digestRes] = await Promise.all([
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
      ]);
      setData(findingsRes);
      setHistory(historyRes.scans || []);
      setStories(invRes.attackPathStories || []);
      setDigest(digestRes.digest || null);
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
                : data?.planTier === 'seed'
                  ? `${activeOrg?.name || 'Securiq'} Security Overview`
                  : `${activeOrg?.name || 'Securiq'} AWS Security Overview`}
            </h1>
            <p className="sq-muted">
              {data?.account
                ? `${data.account.alias} · AWS Accounts: ${data.accountsCount ?? 1}${data.planTier === 'free' ? '/1' : data.planTier === 'seed' ? '/3' : ' (Unlimited)'} · ${data.planTier.toUpperCase()} PLAN`
                : `Connect an AWS account to start monitoring · ${(data?.planTier || activeOrg?.plan_tier || 'free').toUpperCase()} PLAN`}
            </p>
          </div>

          <div className="sq-dash-actions">
            {data?.account ? (
              <ScanButton
                loading={scanning}
                disabled={Boolean(data.freeCooldownUntil)}
                onClick={handleRunScan}
              />
            ) : (
              <Link to="/connect" className="sq-btn-primary">Connect AWS</Link>
            )}
          </div>
        </div>

        {data?.freeCooldownUntil && (
          <div className="sq-alert sq-alert-warn">
            <Clock size={16} />
            <span>
              Free plan scan quota reached (1/1 this month). Next manual scan unlocks on{' '}
              <strong>{new Date(data.freeCooldownUntil).toLocaleDateString()}</strong>. Upgrade to Seed for daily scans.
            </span>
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

        {data && data.lockedCount > 0 && (
          <div className="sq-alert sq-alert-warn">
            <Lock size={16} />
            <span>
              Free plan unlocks your top 3 failing findings. Upgrade to Seed ($149/mo) to unlock {data.lockedCount} additional finding(s), daily scans, Terraform/CLI remediation, and compliance mapping.
            </span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Upgrade to Seed
            </Link>
          </div>
        )}

        {data?.planTier === 'seed' && (
          <section className="sq-connect-grid">
            <div className="sq-card">
              <h2>Automated Scanning &amp; Compliance</h2>
              <p className="sq-muted">Daily scheduled AWS reconciliation is enabled for up to 3 accounts.</p>
              <p className="sq-muted">SOC 2 Trust Services Criteria &amp; CIS AWS v7.1.0 mappings unlocked.</p>
            </div>
            <div className="sq-card">
              <h2>Quick Actions</h2>
              <div className="sq-row" style={{ gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                <Link to="/reports" className="sq-btn-primary">Export Security PDF</Link>
                <Link to="/integrations/slack" className="sq-btn-ghost">Configure Slack Alerts</Link>
              </div>
            </div>
          </section>
        )}

        {data?.planTier === 'scale' && (
          <section className="sq-connect-grid">
            <div className="sq-card">
              <h2>Trust Center &amp; Audit Evidence</h2>
              <p className="sq-muted">
                Shareable Trust Page: <code className="sq-mono">trust.securiq.co/{activeOrg?.slug || 'org'}</code>
              </p>
              <p className="sq-muted">12-month audit evidence retention active.</p>
              <div className="sq-row" style={{ gap: '0.75rem', marginTop: '0.75rem' }}>
                <Link to="/trust-center" className="sq-btn-primary">Manage Trust Center</Link>
                <Link to="/reports" className="sq-btn-ghost">Export Evidence</Link>
              </div>
            </div>
            <div className="sq-card">
              <h2>GitHub Terraform Automation</h2>
              <p className="sq-muted">
                Connect repositories to generate reviewable Terraform remediation pull requests for failing findings.
              </p>
              <div style={{ marginTop: '0.75rem' }}>
                <Link to="/integrations/github" className="sq-btn-primary">Open GitHub Automation</Link>
              </div>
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
