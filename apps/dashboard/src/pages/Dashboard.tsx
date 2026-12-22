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

  const criticalCount = data?.criticalBlockers.length ?? 0;
  const gapCount = data?.complianceGaps.length ?? 0;
  const passingCount = data?.passingControls.length ?? 0;
  const totalChecks = criticalCount + gapCount + passingCount;
  const allOpen = [...(data?.criticalBlockers || []), ...(data?.complianceGaps || [])];
  const topThree = [...allOpen]
    .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9))
    .slice(0, 3);
  const effectivePlan = data?.planTier || activeOrg?.plan_tier || 'seed';
  const maxAccounts = effectivePlan === 'scale' ? 5 : 3;

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />

      <main className="sq-main">
        {/* Header Row */}
        <div className="sq-dash-header">
          <div>
            <h1 style={{ fontSize: '1.65rem', letterSpacing: '-0.03em' }}>
              {activeOrg?.name || 'Securiq Workspace'}
            </h1>
            <p className="sq-muted" style={{ margin: 0, fontSize: '0.84rem' }}>
              {data?.account
                ? `${data.account.alias} · ${effectivePlan.toUpperCase()} plan`
                : `Cloud security posture · ${effectivePlan.toUpperCase()} plan`}
            </p>
          </div>

          <div className="sq-dash-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Link to="/reports" className="sq-pebble-icon-btn" style={{ height: '38px', padding: '0 14px' }}>
              Export PDF
            </Link>
            {data?.account ? (
              <ScanButton loading={scanning} onClick={handleRunScan} />
            ) : (
              <Link to="/connect" className="sq-btn-primary" style={{ borderRadius: '999px', padding: '9px 18px' }}>
                Connect AWS
              </Link>
            )}
          </div>
        </div>

        {activeOrg?.subscription_status === 'trialing' && activeOrg?.trial_ends_at && (
          <div className="sq-alert sq-alert-warn" style={{ borderRadius: '14px' }}>
            <Clock size={15} />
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
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 14px', fontSize: '0.78rem', borderRadius: '999px' }}>
              Manage Plan
            </Link>
          </div>
        )}

        {error && (
          <div className="sq-alert sq-alert-error" style={{ borderRadius: '14px' }}>
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {/* Pebble-style Summary Hero Bento */}
        <section className="sq-bento-hero" aria-label="Security posture summary">
          <div className="sq-bento-hero-top">
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 500, color: '#71717a', marginBottom: '8px' }}>
                Securiq Score
              </div>
              <div className="sq-bento-score">
                {data?.securiqScore !== null && data?.securiqScore !== undefined ? `${data.securiqScore}` : '—'}
                <span>/100</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#71717a', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={12} />
                <span>
                  {data?.lastScannedAt
                    ? `Last scanned ${new Date(data.lastScannedAt).toLocaleString()}`
                    : 'Not scanned yet — connect AWS to run your first check'}
                </span>
              </div>
            </div>

            <div className="sq-bento-tiles">
              <div className="sq-bento-tile">
                <div className="sq-bento-tile-label">Critical</div>
                <div className="sq-bento-tile-value" style={{ color: criticalCount > 0 ? '#fca5a5' : '#fafafa' }}>
                  {criticalCount}
                </div>
              </div>
              <div className="sq-bento-tile">
                <div className="sq-bento-tile-label">Gaps</div>
                <div className="sq-bento-tile-value" style={{ color: gapCount > 0 ? '#fcd34d' : '#fafafa' }}>
                  {gapCount}
                </div>
              </div>
              <div className="sq-bento-tile">
                <div className="sq-bento-tile-label">Passing</div>
                <div className="sq-bento-tile-value" style={{ color: passingCount > 0 ? '#6ee7b7' : '#fafafa' }}>
                  {passingCount}
                </div>
              </div>
              <div className="sq-bento-tile">
                <div className="sq-bento-tile-label">AWS Accounts</div>
                <div className="sq-bento-tile-value">
                  {data?.accountsCount ?? (data?.account ? 1 : 0)}
                  <span style={{ fontSize: '0.82rem', color: '#71717a', fontWeight: 400 }}>/{maxAccounts}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="sq-bento-bar" aria-label="Control status distribution">
            {totalChecks > 0 ? (
              <>
                <div style={{ width: `${(passingCount / totalChecks) * 100}%`, background: '#34d399' }} />
                <div style={{ width: `${(gapCount / totalChecks) * 100}%`, background: '#fbbf24' }} />
                <div style={{ width: `${(criticalCount / totalChecks) * 100}%`, background: '#f87171' }} />
              </>
            ) : (
              <div style={{ width: '100%', background: 'rgba(255,255,255,0.06)' }} />
            )}
          </div>
        </section>

        {/* 3-Column Bento Grid */}
        <section className="sq-bento-3col">
          {/* Card 1: Top Priorities */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={15} />
                <span>Top priorities</span>
              </h2>
              <Link to="/findings" style={{ fontSize: '0.75rem', color: '#71717a', textDecoration: 'none' }}>
                View all
              </Link>
            </div>
            {topThree.length === 0 ? (
              <div className="sq-bento-list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px', padding: '16px' }}>
                <span style={{ fontSize: '0.86rem', color: '#e4e4e7', fontWeight: 500 }}>No open blockers</span>
                <span style={{ fontSize: '0.78rem', color: '#71717a', lineHeight: 1.5 }}>
                  {data?.account
                    ? 'Run a scan to inspect your AWS posture.'
                    : 'Connect a read-only AWS role to rank your highest-impact fixes.'}
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {topThree.map((item) => (
                  <div key={item.id} className="sq-bento-list-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#fafafa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#71717a', marginTop: '2px' }}>
                        {item.ruleId} · {item.severity}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sq-pebble-icon-btn"
                      style={{ height: '30px', padding: '0 10px', flexShrink: 0 }}
                      onClick={() => setSelectedFinding(item)}
                    >
                      Fix <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Plan & Quick Actions */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Workspace &amp; plan</h2>
              <span className="sq-plan-badge">{effectivePlan.toUpperCase()}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#a1a1aa', lineHeight: 1.55 }}>
              {effectivePlan === 'scale'
                ? 'Automated monitoring, Slack/email alerts, API keys, and signed webhooks active for up to 5 AWS accounts.'
                : 'On-demand manual scans and Terraform/CLI fixes for up to 3 AWS accounts.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
              <Link to="/scan" className="sq-bento-list-row" style={{ textDecoration: 'none', color: '#e4e4e7', fontSize: '0.82rem', fontWeight: 500 }}>
                <span>Run website security scan</span>
                <ArrowRight size={13} color="#71717a" />
              </Link>
              {effectivePlan === 'scale' ? (
                <Link to="/integrations/api" className="sq-bento-list-row" style={{ textDecoration: 'none', color: '#e4e4e7', fontSize: '0.82rem', fontWeight: 500 }}>
                  <span>API keys &amp; webhooks</span>
                  <ArrowRight size={13} color="#71717a" />
                </Link>
              ) : (
                <Link to="/billing" className="sq-bento-list-row" style={{ textDecoration: 'none', color: '#fafafa', fontSize: '0.82rem', fontWeight: 600 }}>
                  <span>Upgrade to Scale ($399/mo)</span>
                  <ArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>

          {/* Card 3: Digest & Recent Scans */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Digest &amp; activity</h2>
              {digest && effectivePlan !== 'seed' && (
                <button type="button" className="sq-pebble-icon-btn" style={{ height: '26px', padding: '0 9px', fontSize: '0.72rem' }} onClick={handleSendDigest}>
                  Send Slack
                </button>
              )}
            </div>
            {digest && (
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#a1a1aa', lineHeight: 1.5 }}>
                {digest.summaryText}
              </p>
            )}
            {digestSentMsg && <p style={{ color: '#6ee7b7', fontSize: '0.78rem', margin: 0 }}>{digestSentMsg}</p>}
            {history.length === 0 ? (
              <div className="sq-bento-list-row" style={{ fontSize: '0.8rem', color: '#71717a' }}>
                No scans recorded yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {history.slice(0, 3).map((sc) => (
                  <div key={sc.id} className="sq-bento-list-row">
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#fafafa', fontWeight: 500 }}>
                        {sc.trigger_type} · {sc.status}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#71717a' }}>
                        {new Date(sc.started_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="sq-mono" style={{ fontSize: '0.82rem', color: '#e4e4e7' }}>
                      {sc.securiq_score ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {latestAudit && (
          <section className="sq-bento-card">
            <div className="sq-bento-card-head">
              <div>
                <h2>Latest website audit</h2>
                <p className="sq-muted" style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
                  {latestAudit.domain} ({latestAudit.detectedPlatform}) · Score <strong>{latestAudit.auditScore}/100</strong> · Indicators: <strong>{latestAudit.malwareFindingsCount}</strong>
                  {latestAudit.malwareLocked ? ' (Locked — Seed+)' : ''}
                </p>
              </div>
              <Link to="/scan" className="sq-pebble-icon-btn" style={{ height: '34px', padding: '0 14px' }}>
                Open scan
              </Link>
            </div>
          </section>
        )}

        {stories.length > 0 && (
          <section className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Attack paths</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
              {stories.map((story) => (
                <div key={story.id} className="sq-bento-list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#fafafa' }}>
                    {story.severity} · {story.title}
                  </div>
                  {story.steps.map((step) => (
                    <div key={step} style={{ fontSize: '0.78rem', color: '#a1a1aa', lineHeight: 1.45 }}>
                      {step}
                    </div>
                  ))}
                  <div style={{ color: '#e4e4e7', fontSize: '0.78rem', marginTop: '2px' }}>
                    Break point: {story.breakingFix}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Findings Buckets */}
        <section className="sq-bento-card">
          <div className="sq-bento-card-head">
            <h2>Critical blockers</h2>
            <span style={{ fontSize: '0.75rem', color: '#71717a' }}>{criticalCount}</span>
          </div>
          <FindingsTable
            items={data?.criticalBlockers || []}
            emptyText="No Critical Blockers detected."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>

        <section className="sq-bento-card">
          <div className="sq-bento-card-head">
            <h2>Compliance gaps</h2>
            <span style={{ fontSize: '0.75rem', color: '#71717a' }}>{gapCount}</span>
          </div>
          <FindingsTable
            items={data?.complianceGaps || []}
            emptyText="No High/Medium compliance gaps detected."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>

        <section className="sq-bento-card">
          <div className="sq-bento-card-head">
            <h2>Passing controls</h2>
            <span style={{ fontSize: '0.75rem', color: '#71717a' }}>{passingCount}</span>
          </div>
          <FindingsTable
            items={data?.passingControls || []}
            emptyText="Run a scan to inspect passing controls."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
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
