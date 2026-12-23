import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Clock, ShieldAlert, ArrowRight, CheckCircle2 } from 'lucide-react';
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

export default function Dashboard() {
  const { accessToken, activeOrg, user } = useAuth();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<FindingsResponse | null>(null);
  const [history, setHistory] = useState<ScanRunRow[]>([]);
  const [stories, setStories] = useState<AttackPathStory[]>([]);
  const [digest, setDigest] = useState<WeeklyDigest | null>(null);
  const [latestAudit, setLatestAudit] = useState<LatestWebsiteAudit | null>(null);
  const [digestSentMsg, setDigestSentMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);

  const loadDashboard = async () => {
    if (!accessToken || !activeOrg) {
      setLatestAudit(null);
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
  const allOpen = [...(data?.criticalBlockers || []), ...(data?.complianceGaps || [])];
  const topThree = [...allOpen]
    .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9))
    .slice(0, 3);
  const effectivePlan = data?.planTier || activeOrg?.plan_tier || 'seed';
  const maxAccounts = effectivePlan === 'scale' ? 5 : 3;

  const hour = new Date().getHours();
  const greetingPrefix = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName =
    String(user?.user_metadata?.first_name || '').trim() ||
    String(user?.email || '').split('@')[0] ||
    'there';

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const startOfWeek = new Date(now);
  const dayIdx = (startOfWeek.getDay() + 6) % 7; // Monday = 0
  startOfWeek.setDate(startOfWeek.getDate() - dayIdx + weekOffset * 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const dayScans = history.filter((sc) => sc.started_at?.slice(0, 10) === key);
    const latestDayScan = dayScans[0];
    return {
      key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dateNum: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      score: latestDayScan?.securiq_score ?? null,
      scanCount: dayScans.length,
    };
  });

  const filteredHistory =
    selectedDayKey && selectedDayKey !== todayKey
      ? history.filter((sc) => sc.started_at?.slice(0, 10) === selectedDayKey)
      : history;

  const recommendations =
    allOpen.length > 0
      ? allOpen
          .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9))
          .slice(0, 4)
          .map((f) => ({
            label: f.title,
            sub: `${f.service} · ${f.severity}`,
            done: false,
            to: user?.id ? `/u/${user.id}/dashboard/recommendations` : '/dashboard/recommendations',
          }))
      : [
          {
            label: data?.account ? 'AWS account connected' : 'Connect read-only AWS role',
            sub: data?.account ? 'IAM AssumeRole active' : 'Setup required',
            done: Boolean(data?.account),
            to: user?.id ? `/u/${user.id}/dashboard/accounts` : '/dashboard/accounts',
          },
          {
            label: history.length > 0 ? 'Initial assessment complete' : 'Run your first security assessment',
            sub: history.length > 0 ? 'Posture scored' : 'Manual scan',
            done: history.length > 0,
            to: user?.id ? `/u/${user.id}/dashboard/assessments` : '/dashboard/assessments',
          },
        ];

  const lastScore = data?.securiqScore ?? null;
  const prevScore = history.length >= 2 ? history[1]?.securiq_score ?? null : null;
  const scoreDelta =
    lastScore !== null && prevScore !== null ? lastScore - prevScore : null;
  const scoreColor =
    lastScore === null
      ? '#52525b'
      : lastScore >= 80
        ? '#34d399'
        : lastScore >= 55
          ? '#fbbf24'
          : '#f87171';
  const scoreLabel =
    lastScore === null
      ? 'Not scanned yet'
      : lastScore >= 80
        ? 'Good Security Posture'
        : lastScore >= 55
          ? 'Needs Attention'
          : 'Critical Risk';
  const gaugeRadius = 26;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    lastScore === null ? gaugeCirc : gaugeCirc * (1 - Math.max(0, Math.min(100, lastScore)) / 100);

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />

      <main className="sq-main">
        {/* Greeting + Radial Securiq Security Score (AWS + Website) */}
        <section className="sq-greeting-hero">
          <div>
            <h1 style={{ fontSize: '2rem', letterSpacing: '-0.03em', margin: 0, color: '#fafafa' }}>
              {greetingPrefix}, {firstName}
            </h1>
            <p className="sq-muted" style={{ margin: '6px 0 0', fontSize: '0.88rem' }}>
              {effectivePlan === 'scale'
                ? "Here's what's happening across your monitored cloud infrastructure."
                : "Here's your latest cloud security assessment."}
            </p>
            <div style={{ marginTop: '8px', fontSize: '0.76rem', color: '#71717a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={12} />
              <span>
                {data?.lastScannedAt
                  ? `Last updated ${new Date(data.lastScannedAt).toLocaleString()}`
                  : 'No completed assessment yet'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/findings" className="sq-score-gauge-btn" title="View detailed security posture">
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={gaugeRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={gaugeRadius}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  strokeDashoffset={gaugeOffset}
                  transform="rotate(-90 32 32)"
                  style={{ transition: 'stroke-dashoffset 450ms ease' }}
                />
                <text
                  x="32"
                  y="36"
                  textAnchor="middle"
                  fill="#fafafa"
                  fontSize="14"
                  fontWeight="700"
                >
                  {lastScore !== null ? lastScore : '—'}
                </text>
              </svg>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#71717a', fontWeight: 500 }}>
                  Securiq Score (AWS)
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#fafafa', marginTop: '2px' }}>
                  {lastScore !== null ? `${lastScore}/100` : '—/100'}
                </div>
                <div style={{ fontSize: '0.7rem', color: scoreColor, marginTop: '2px' }}>
                  {scoreLabel}
                  {scoreDelta !== null ? ` (${scoreDelta >= 0 ? '+' : ''}${scoreDelta})` : ''}
                </div>
              </div>
            </Link>

            <div className="sq-bento-tile" style={{ minWidth: '118px', padding: '12px 14px' }}>
              <div className="sq-bento-tile-label">Website Score</div>
              <div className="sq-bento-tile-value" style={{ fontSize: '1.3rem' }}>
                {latestAudit ? latestAudit.auditScore : '—'}
                <span style={{ fontSize: '0.75rem', color: '#71717a', fontWeight: 400 }}>/100</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch' }}>
              {data?.account ? (
                <button
                  type="button"
                  className="sq-btn-primary"
                  disabled={scanning}
                  onClick={handleRunScan}
                  style={{ borderRadius: '999px', padding: '9px 18px', justifyContent: 'center' }}
                >
                  {scanning ? 'Scanning AWS…' : 'Scan AWS'}
                </button>
              ) : (
                <Link
                  to={user?.id ? `/u/${user.id}/connect` : '/connect'}
                  className="sq-btn-primary"
                  style={{ borderRadius: '999px', padding: '9px 18px', justifyContent: 'center' }}
                >
                  Scan AWS
                </Link>
              )}
              <Link
                to={user?.id ? `/u/${user.id}/scan` : '/scan'}
                className="sq-btn-ghost"
                style={{ borderRadius: '999px', padding: '8px 18px', justifyContent: 'center' }}
              >
                Scan Website
              </Link>
            </div>
          </div>
        </section>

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

        {/* 7-Day Week Strip (from wireframe) */}
        <section aria-label="Weekly security timeline">
          <div className="sq-week-wrap">
            <button
              type="button"
              className="sq-pebble-icon-btn"
              aria-label="Previous week"
              style={{ width: '32px', height: '32px', padding: 0 }}
              onClick={() => setWeekOffset((w) => w - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <div className="sq-week-grid">
              {weekDays.map((day) => {
                const active = selectedDayKey === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    className={`sq-day-card ${active ? 'active' : ''}`}
                    onClick={() => setSelectedDayKey(day.key)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                      <span className="sq-day-name">{day.label}</span>
                      <span className="sq-day-date">{day.dateNum}</span>
                    </div>
                    <div className="sq-day-meta">
                      {day.score !== null ? (
                        <>Score {day.score} · {day.scanCount} scan{day.scanCount === 1 ? '' : 's'}</>
                      ) : (
                        <>No scan</>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="sq-pebble-icon-btn"
              aria-label="Next week"
              style={{ width: '32px', height: '32px', padding: 0 }}
              onClick={() => setWeekOffset((w) => w + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', fontSize: '0.78rem', color: '#71717a', padding: '0 40px' }}>
            <span>
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} ·{' '}
              {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span>
              {selectedDayKey === todayKey ? 'Showing all recent activity' : `Filtered by ${selectedDayKey}`}
            </span>
          </div>
        </section>

        {/* 4-Column Bento Grid (exact wireframe order) */}
        <section className="sq-bento-4col">
          {/* 1. Recommendations */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Recommendations</h2>
              <Link
                to={user?.id ? `/u/${user.id}/dashboard/recommendations` : '/dashboard/recommendations'}
                style={{ fontSize: '0.72rem', color: '#8892b0', textDecoration: 'none' }}
              >
                View all
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recommendations.map((rec) => (
                <Link
                  key={rec.label}
                  to={rec.to}
                  className="sq-bento-list-row"
                  style={{ textDecoration: 'none', color: rec.done ? '#64748b' : '#e6f1ff', fontSize: '0.8rem', padding: '10px 12px' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <CheckCircle2 size={14} color={rec.done ? '#34d399' : '#60a5fa'} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: rec.done ? 'line-through' : 'none' }}>
                      {rec.label}
                    </span>
                  </span>
                  <span style={{ fontSize: '0.68rem', color: '#8892b0', flexShrink: 0 }}>{rec.sub}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* 2. Top Priorities */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={14} />
                <span>Top priorities</span>
              </h2>
              <Link to="/findings" style={{ fontSize: '0.72rem', color: '#71717a', textDecoration: 'none' }}>
                All
              </Link>
            </div>
            {topThree.length === 0 ? (
              <div className="sq-bento-list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px', padding: '14px' }}>
                <span style={{ fontSize: '0.82rem', color: '#e4e4e7', fontWeight: 500 }}>No open blockers</span>
                <span style={{ fontSize: '0.76rem', color: '#71717a', lineHeight: 1.45 }}>
                  Critical: {criticalCount} · Gaps: {gapCount} · Passing: {passingCount}
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {topThree.map((item) => (
                  <div key={item.id} className="sq-bento-list-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fafafa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#71717a', marginTop: '2px' }}>
                        {item.ruleId} · {item.severity}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sq-pebble-icon-btn"
                      style={{ height: '28px', padding: '0 9px', flexShrink: 0 }}
                      onClick={() => setSelectedFinding(item)}
                    >
                      Fix
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Workspace & Plan */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Workspace &amp; plan</h2>
              <span className="sq-plan-badge">{effectivePlan.toUpperCase()}</span>
            </div>
            <div className="sq-bento-list-row" style={{ fontSize: '0.8rem' }}>
              <span style={{ color: '#a1a1aa' }}>AWS Accounts</span>
              <strong style={{ color: '#fafafa' }}>
                {data?.accountsCount ?? (data?.account ? 1 : 0)}/{maxAccounts}
              </strong>
            </div>
            <div className="sq-bento-list-row" style={{ fontSize: '0.8rem' }}>
              <span style={{ color: '#a1a1aa' }}>Critical / Gaps</span>
              <strong style={{ color: '#fafafa' }}>{criticalCount} / {gapCount}</strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: 'auto' }}>
              <Link to="/reports" className="sq-bento-list-row" style={{ textDecoration: 'none', color: '#e4e4e7', fontSize: '0.78rem', fontWeight: 500 }}>
                <span>Export Security PDF</span>
                <ArrowRight size={12} color="#71717a" />
              </Link>
              <Link to="/billing" className="sq-bento-list-row" style={{ textDecoration: 'none', color: '#fafafa', fontSize: '0.78rem', fontWeight: 600 }}>
                <span>{effectivePlan === 'scale' ? 'Manage Scale plan' : 'Upgrade to Scale'}</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {/* 4. Digest & Activity */}
          <div className="sq-bento-card">
            <div className="sq-bento-card-head">
              <h2>Digest &amp; activity</h2>
              {digest && effectivePlan !== 'seed' && (
                <button type="button" className="sq-pebble-icon-btn" style={{ height: '24px', padding: '0 8px', fontSize: '0.7rem' }} onClick={handleSendDigest}>
                  Slack
                </button>
              )}
            </div>
            {digest && (
              <p style={{ margin: 0, fontSize: '0.76rem', color: '#a1a1aa', lineHeight: 1.45 }}>
                {digest.summaryText}
              </p>
            )}
            {digestSentMsg && <p style={{ color: '#6ee7b7', fontSize: '0.75rem', margin: 0 }}>{digestSentMsg}</p>}
            {filteredHistory.length === 0 ? (
              <div className="sq-bento-list-row" style={{ fontSize: '0.78rem', color: '#71717a' }}>
                No scans for this date.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredHistory.slice(0, 3).map((sc) => (
                  <div key={sc.id} className="sq-bento-list-row">
                    <div>
                      <div style={{ fontSize: '0.78rem', color: '#fafafa', fontWeight: 500 }}>
                        {sc.trigger_type} · {sc.status}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#71717a' }}>
                        {new Date(sc.started_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="sq-mono" style={{ fontSize: '0.78rem', color: '#e4e4e7' }}>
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

        {/* Upgrade Banner (only shown on Seed / lower plan) */}
        {effectivePlan !== 'scale' && (
          <section className="sq-upgrade-banner" aria-label="Upgrade to Scale">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span className="sq-plan-badge">SCALE</span>
                <strong style={{ fontSize: '0.96rem', color: '#fafafa' }}>
                  Top features you&rsquo;re missing on Seed
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.83rem', color: '#a1a1aa', lineHeight: 1.55 }}>
                Automated threat monitoring &middot; Slack &amp; email alerts &middot; Developer API keys (<code>/api/v1/*</code>) &middot; Signed webhooks &middot; Up to 5 AWS accounts
              </p>
            </div>
            <Link to="/billing" className="sq-btn-primary" style={{ borderRadius: '999px', padding: '10px 20px', whiteSpace: 'nowrap' }}>
              Upgrade to Scale &rarr;
            </Link>
          </section>
        )}

        {/* Two Side-by-Side Bento Divs: Compliance Gaps & Fixes Done */}
        <section className="sq-bento-2col">
          <div className="sq-bento-card" style={{ minHeight: '260px' }}>
            <div className="sq-bento-card-head">
              <h2>Compliance gaps</h2>
              <span style={{ fontSize: '0.78rem', color: '#71717a' }}>{gapCount}</span>
            </div>
            <FindingsTable
              items={data?.complianceGaps || []}
              emptyText="No High/Medium compliance gaps detected."
              onSelectFinding={(item) => setSelectedFinding(item)}
            />
          </div>

          <div className="sq-bento-card" style={{ minHeight: '260px' }}>
            <div className="sq-bento-card-head">
              <h2>Fixes done</h2>
              <span style={{ fontSize: '0.78rem', color: '#6ee7b7' }}>{passingCount}</span>
            </div>
            <FindingsTable
              items={data?.passingControls || []}
              emptyText="Run a scan to inspect verified fixes and passing controls."
              onSelectFinding={(item) => setSelectedFinding(item)}
            />
          </div>
        </section>

        {/* Critical Blockers */}
        <section className="sq-bento-card" style={{ minHeight: '200px' }}>
          <div className="sq-bento-card-head">
            <h2>Critical blockers</h2>
            <span style={{ fontSize: '0.78rem', color: '#71717a' }}>{criticalCount}</span>
          </div>
          <FindingsTable
            items={data?.criticalBlockers || []}
            emptyText="No Critical Blockers detected."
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
