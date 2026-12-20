import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Lock, ShieldCheck, AlertCircle, ShieldAlert } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface AuditFinding {
  id: string;
  category: string;
  severity: string;
  title: string;
  plainLanguage: string;
  fix: string;
}

interface MalwareFinding {
  id: string;
  category: string;
  severity: string;
  title: string;
  indicator: string;
  plainLanguage: string;
  fix: string;
}

interface WebsiteAuditRecord {
  id: string;
  targetUrl: string;
  domain: string;
  detectedPlatform: string;
  auditScore: number;
  auditFindings: AuditFinding[];
  scriptsAnalyzed: number;
  malwareFindingsCount: number;
  malwareLocked: boolean;
  malwareFindings: MalwareFinding[];
  createdAt: string;
}

const GUEST_AUDITS_KEY = 'securiq_guest_website_audits_v1';

function readGuestAudits(): WebsiteAuditRecord[] {
  try {
    const raw = window.localStorage.getItem(GUEST_AUDITS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestAudits(items: WebsiteAuditRecord[]) {
  try {
    window.localStorage.setItem(GUEST_AUDITS_KEY, JSON.stringify(items.slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
}

export default function WebsiteAuditPage() {
  const { user, accessToken, activeOrg } = useAuth();
  const [urlInput, setUrlInput] = useState('');
  const [audits, setAudits] = useState<WebsiteAuditRecord[]>(() => readGuestAudits());
  const [selected, setSelected] = useState<WebsiteAuditRecord | null>(() => readGuestAudits()[0] || null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    if (!accessToken || !activeOrg) {
      const local = readGuestAudits();
      setAudits(local);
      if (local[0] && !selected) {
        setSelected(local[0]);
      }
      return;
    }
    try {
      const res = await apiRequest<{ audits: WebsiteAuditRecord[] }>('/api/website-audit/history', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setAudits(res.audits || []);
      if (res.audits?.[0] && !selected) {
        setSelected(res.audits[0]);
      }
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load website audits.');
    }
  };

  useEffect(() => {
    loadHistory();
  }, [accessToken, activeOrg?.id]);

  const handleScan = async (e: FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setScanning(true);
    setError('');
    try {
      const useAuthenticatedScan = Boolean(accessToken && activeOrg);
      const res = await apiRequest<{ audit: WebsiteAuditRecord }>(
        useAuthenticatedScan ? '/api/website-audit/scan' : '/api/website-audit/free-scan',
        {
          method: 'POST',
          token: useAuthenticatedScan ? accessToken : null,
          orgId: useAuthenticatedScan ? activeOrg?.id : null,
          body: { url: urlInput.trim() },
        }
      );
      setSelected(res.audit);
      setAudits((prev) => {
        const next = [res.audit, ...prev.filter((a) => a.id !== res.audit.id)];
        if (!useAuthenticatedScan) {
          writeGuestAudits(next);
        }
        return next;
      });
      setUrlInput('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Website audit failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>1-Click Website Security Scan &amp; Malware Check</h1>
          <p className="sq-muted">
            Works on WordPress, Shopify, Wix, Squarespace, Webflow, and custom-coded websites. Full security audit is included on Free; Malware &amp; Magecart skimmer results unlock instantly on Seed+.
          </p>
        </div>

        <section className="sq-card">
          <form onSubmit={handleScan} className="sq-row" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="sq-input"
              style={{ flex: 1, minWidth: '240px' }}
              placeholder="https://yourstore.com"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              required
            />
            <button type="submit" className="sq-btn-primary" disabled={scanning}>
              <Globe size={15} />
              <span>{scanning ? 'Auditing & Checking Scripts...' : 'Run 1-Click Audit'}</span>
            </button>
          </form>
        </section>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {selected && (
          <>
            <section className="sq-stats-grid">
              <div className="sq-card">
                <span className="sq-label">Website Health Score</span>
                <div className="sq-score-value">
                  {selected.auditScore}
                  <span className="sq-score-denom">/100</span>
                </div>
                <span className="sq-muted sq-small">{selected.domain}</span>
              </div>
              <div className="sq-card">
                <span className="sq-label">Detected Platform</span>
                <div className="sq-metric" style={{ fontSize: '1.35rem' }}>{selected.detectedPlatform}</div>
              </div>
              <div className="sq-card">
                <span className="sq-label">Scripts Inspected</span>
                <div className="sq-metric">{selected.scriptsAnalyzed}</div>
              </div>
              <div className="sq-card">
                <span className="sq-label">Malware / Skimmer Indicators</span>
                <div className="sq-metric sq-metric-red">{selected.malwareFindingsCount}</div>
              </div>
            </section>

            {/* Part A: Full Website Security Audit (Free + Paid) */}
            <section className="sq-card">
              <h2><ShieldCheck size={18} /> Website Security Audit (Included)</h2>
              <div className="sq-form-stack" style={{ marginTop: '0.75rem' }}>
                {selected.auditFindings.map((f) => (
                  <div key={f.id} className="sq-ext-box">
                    <div className="sq-page-head-row">
                      <strong>[{f.severity}] {f.title}</strong>
                      <span className="sq-muted" style={{ fontSize: '0.78rem' }}>{f.category}</span>
                    </div>
                    <p className="sq-muted" style={{ marginTop: '0.25rem', fontSize: '0.86rem' }}>
                      {f.plainLanguage}
                    </p>
                    {f.severity !== 'PASS' && (
                      <p style={{ color: '#fb923c', fontSize: '0.82rem', marginTop: '0.25rem' }}>
                        Fix: {f.fix}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Part B: Side-by-Side Malware & Magecart Skimmer Detection (Locked on Free, Instant Unlock on Paid) */}
            <section className="sq-card">
              <h2><ShieldAlert size={18} /> Malware Injection &amp; Magecart Skimmer Detection</h2>
              {selected.malwareLocked ? (
                <div className="sq-alert sq-alert-warn" style={{ marginTop: '0.75rem' }}>
                  <Lock size={16} />
                  <span>
                    Malware &amp; Magecart scan completed alongside your audit ({selected.malwareFindingsCount} indicator(s) recorded). Upgrade to Seed ($149/mo) to unlock these results immediately without rescanning.
                  </span>
                  <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
                    Unlock Results
                  </Link>
                </div>
              ) : selected.malwareFindings.length === 0 ? (
                <p className="sq-muted" style={{ marginTop: '0.5rem' }}>
                  No Magecart skimmers, obfuscated JS, hidden iframes, or unknown external scripts detected across {selected.scriptsAnalyzed} script(s).
                </p>
              ) : (
                <div className="sq-form-stack" style={{ marginTop: '0.75rem' }}>
                  {selected.malwareFindings.map((m) => (
                    <div key={m.id} className="sq-ext-box">
                      <strong>[{m.severity}] {m.title}</strong>
                      <div className="sq-mono sq-muted" style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                        {m.indicator}
                      </div>
                      <p className="sq-muted" style={{ marginTop: '0.3rem', fontSize: '0.86rem' }}>
                        {m.plainLanguage}
                      </p>
                      <p style={{ color: '#fb923c', fontSize: '0.82rem', marginTop: '0.25rem' }}>
                        Fix: {m.fix}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {audits.length > 1 && (
          <section className="sq-card">
            <h2>Recent Website Audits</h2>
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Platform</th>
                    <th>Score</th>
                    <th>Malware Indicators</th>
                    <th>Scanned</th>
                  </tr>
                </thead>
                <tbody>
                  {audits.map((a) => (
                    <tr key={a.id} onClick={() => setSelected(a)} style={{ cursor: 'pointer' }}>
                      <td>{a.domain}</td>
                      <td>{a.detectedPlatform}</td>
                      <td className="sq-mono">{a.auditScore}/100</td>
                      <td>{a.malwareFindingsCount} {a.malwareLocked ? '(Locked)' : ''}</td>
                      <td className="sq-muted">{new Date(a.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
