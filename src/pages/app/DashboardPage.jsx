import React, { useEffect, useState } from 'react';
import { RefreshCw, Wrench, Lock, AlertCircle, X, Copy, Check, ShieldCheck } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/appApi';
import { useAppAuth } from '../../context/AppAuthContext';
import './AppPages.css';

function FindingsBucket({ title, items, emptyText, onSelect }) {
  return (
    <section className="sq-app-card">
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className="sq-app-muted">{emptyText}</p>
      ) : (
        <div className="sq-app-table-wrap">
          <table className="sq-app-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Severity</th>
                <th>Finding</th>
                <th>Resource</th>
                <th>Region</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.ruleId}</code></td>
                  <td>
                    <span className={`sq-sev-badge sq-sev-${item.severity.toLowerCase()}`}>
                      {item.severity}
                    </span>
                  </td>
                  <td>
                    <strong>{item.title}</strong>
                    <div className="sq-app-muted">SOC 2 {item.soc2.join(', ')} · {item.cis}</div>
                  </td>
                  <td><code>{item.resourceArn}</code></td>
                  <td>{item.region}</td>
                  <td>
                    {item.locked ? (
                      <button type="button" className="sq-app-btn-locked" onClick={() => onSelect(item)}>
                        <Lock size={14} />
                        <span>Upgrade to Unlock</span>
                      </button>
                    ) : (
                      <button type="button" className="sq-app-btn-secondary" onClick={() => onSelect(item)}>
                        <Wrench size={14} />
                        <span>View Fix</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function DashboardPage({ onNavigate }) {
  const { user, accessToken, activeOrg, signOut } = useAppAuth();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [selectedFinding, setSelectedFinding] = useState(null);
  const [fixData, setFixData] = useState(null);
  const [fixError, setFixError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');
  const [copied, setCopied] = useState(null);

  const loadDashboard = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const [findingsRes, historyRes] = await Promise.all([
        apiRequest('/api/findings', { token: accessToken, orgId: activeOrg.id }),
        apiRequest('/api/scan/history', { token: accessToken, orgId: activeOrg.id }),
      ]);
      setData(findingsRes);
      setHistory(historyRes.scans || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard.');
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [accessToken, activeOrg?.id]);

  useEffect(() => {
    if (!selectedFinding || !accessToken || !activeOrg) return;
    let cancelled = false;
    setFixData(null);
    setFixError('');
    setVerifyMsg('');
    apiRequest(`/api/fix/${selectedFinding.id}`, { token: accessToken, orgId: activeOrg.id })
      .then((res) => {
        if (!cancelled) setFixData(res);
      })
      .catch((err) => {
        if (!cancelled) setFixError(err instanceof ApiError ? err.message : 'Failed to load fix.');
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFinding?.id, accessToken, activeOrg?.id]);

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

  const handleVerifyFix = async () => {
    if (!selectedFinding || !accessToken || !activeOrg) return;
    setVerifying(true);
    setFixError('');
    setVerifyMsg('');
    try {
      const res = await apiRequest(`/api/fix/${selectedFinding.id}/verify`, {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
      });
      setVerifyMsg(`Targeted re-scan complete. Updated Securiq Score: ${res.score}/100.`);
      await loadDashboard();
    } catch (err) {
      setFixError(err instanceof ApiError ? err.message : 'Verify Fix failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopy = async (text, key) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  return (
    <div className="sq-app-wrapper">
      <div className="sq-app-container">
        <div className="sq-app-subnav">
          <div className="sq-app-tabs">
            <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-connect')}>
              Connect AWS
            </button>
            <button type="button" className="sq-app-tab active" onClick={() => onNavigate('app-dashboard')}>
              Dashboard
            </button>
            <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-report')}>
              Trust Report
            </button>
          </div>
          {user && (
            <button type="button" className="sq-app-btn-secondary" onClick={signOut}>
              Sign Out
            </button>
          )}
        </div>

        <div className="sq-app-head">
          <div>
            <h1>{activeOrg?.name || 'Securiq'} Security Posture</h1>
            <p className="sq-app-muted">
              {data?.account
                ? `${data.account.alias} (${data.account.aws_account_id}) · Plan: ${data.planTier.toUpperCase()}`
                : 'Connect an AWS account to run your first Seed Top 10 scan.'}
            </p>
          </div>

          {data?.account ? (
            <button type="button" className="sq-app-btn-primary" disabled={scanning} onClick={handleRunScan}>
              <RefreshCw size={15} />
              <span>{scanning ? 'Scanning AWS...' : 'Run Scan'}</span>
            </button>
          ) : (
            <button type="button" className="sq-app-btn-primary" onClick={() => onNavigate('app-connect')}>
              Connect AWS
            </button>
          )}
        </div>

        {!user && (
          <div className="sq-app-card">
            <p className="sq-app-muted">Please sign in on Connect AWS first to view your organization dashboard.</p>
            <button type="button" className="sq-app-btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => onNavigate('app-connect')}>
              Go to Connect AWS
            </button>
          </div>
        )}

        {error && (
          <div className="sq-app-alert sq-app-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {user && (
          <>
            <section className="sq-app-score-grid">
              <div className="sq-app-card">
                <span className="sq-app-label">Securiq Score</span>
                <div className="sq-app-score-value">
                  {data?.securiqScore ?? '—'}
                  <span style={{ fontSize: '1rem', fontWeight: 500, color: '#64748b' }}>/100</span>
                </div>
                <span className="sq-app-muted">
                  {data?.lastScannedAt
                    ? `Last scanned ${new Date(data.lastScannedAt).toLocaleString()}`
                    : 'Not scanned yet'}
                </span>
              </div>
              <div className="sq-app-card">
                <span className="sq-app-label">Critical Blockers</span>
                <div className="sq-app-metric sq-metric-red">{data?.criticalBlockers?.length ?? 0}</div>
              </div>
              <div className="sq-app-card">
                <span className="sq-app-label">Compliance Gaps</span>
                <div className="sq-app-metric sq-metric-amber">{data?.complianceGaps?.length ?? 0}</div>
              </div>
              <div className="sq-app-card">
                <span className="sq-app-label">Passing Controls</span>
                <div className="sq-app-metric sq-metric-green">{data?.passingControls?.length ?? 0}</div>
              </div>
            </section>

            {data && data.lockedCount > 0 && (
              <div className="sq-app-alert sq-app-alert-warn">
                <Lock size={16} />
                <span>
                  Free plan unlocks your top 3 failing findings. Upgrade to Seed ($149/mo) to unlock {data.lockedCount} additional finding(s).
                </span>
              </div>
            )}

            <FindingsBucket
              title="Critical Blockers"
              items={data?.criticalBlockers || []}
              emptyText="No Critical Blockers detected."
              onSelect={setSelectedFinding}
            />
            <FindingsBucket
              title="Compliance Gaps"
              items={data?.complianceGaps || []}
              emptyText="No High/Medium compliance gaps detected."
              onSelect={setSelectedFinding}
            />
            <FindingsBucket
              title="Passing Controls"
              items={data?.passingControls || []}
              emptyText="Run a scan to inspect passing controls."
              onSelect={setSelectedFinding}
            />

            <section className="sq-app-card">
              <h2>Scan History</h2>
              {history.length === 0 ? (
                <p className="sq-app-muted">No scans recorded yet.</p>
              ) : (
                <div className="sq-app-table-wrap">
                  <table className="sq-app-table">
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
                          <td><code>{s.securiq_score ?? '—'}</code></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {selectedFinding && (
        <div
          className="sq-app-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedFinding(null);
          }}
        >
          <aside className="sq-app-drawer-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <code style={{ fontSize: '0.8rem' }}>{selectedFinding.ruleId}</code>
                <h2 style={{ margin: '4px 0 0', fontSize: '1.15rem' }}>{selectedFinding.title}</h2>
              </div>
              <button type="button" className="sq-app-btn-secondary" onClick={() => setSelectedFinding(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="sq-app-box">
              <span className="sq-app-label">Affected AWS Resource</span>
              <code style={{ fontSize: '0.82rem', wordBreak: 'break-all' }}>{selectedFinding.resourceArn}</code>
            </div>

            {fixError && (
              <div className="sq-app-alert sq-app-alert-error">
                <AlertCircle size={16} />
                <span>{fixError}</span>
              </div>
            )}
            {verifyMsg && (
              <div className="sq-app-alert sq-app-alert-success">
                <ShieldCheck size={16} />
                <span>{verifyMsg}</span>
              </div>
            )}

            {fixData && (
              <>
                <p className="sq-app-muted">{fixData.remediation.summary}</p>
                <p className="sq-app-muted" style={{ fontSize: '0.82rem' }}>{fixData.remediation.readOnlyNotice}</p>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span className="sq-app-label" style={{ margin: 0 }}>Terraform HCL</span>
                    <button type="button" className="sq-app-btn-secondary" onClick={() => handleCopy(fixData.remediation.terraformHcl, 'hcl')}>
                      {copied === 'hcl' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied === 'hcl' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="sq-app-code-pre"><code>{fixData.remediation.terraformHcl}</code></pre>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span className="sq-app-label" style={{ margin: 0 }}>AWS CLI</span>
                    <button type="button" className="sq-app-btn-secondary" onClick={() => handleCopy(fixData.remediation.awsCli, 'cli')}>
                      {copied === 'cli' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied === 'cli' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="sq-app-code-pre"><code>{fixData.remediation.awsCli}</code></pre>
                </div>

                <button type="button" className="sq-app-btn-primary" disabled={verifying} onClick={handleVerifyFix}>
                  <RefreshCw size={15} />
                  <span>{verifying ? 'Verifying Resource...' : 'Verify Fix'}</span>
                </button>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
