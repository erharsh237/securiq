import React, { useEffect, useState } from 'react';
import { Printer, Share2, Lock, Copy, Check, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/appApi';
import { useAppAuth } from '../../context/AppAuthContext';
import './AppPages.css';

export default function ReportPage({ onNavigate, publicSlug = null }) {
  const { user, accessToken, activeOrg, signOut } = useAppAuth();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const loadReport = async () => {
    try {
      if (publicSlug) {
        const res = await apiRequest(`/api/report/public/${publicSlug}`);
        setReport(res);
        return;
      }
      if (!accessToken || !activeOrg) return;
      const res = await apiRequest('/api/report/summary', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setReport(res);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load Buyer Security Report.');
    }
  };

  useEffect(() => {
    loadReport();
  }, [accessToken, activeOrg?.id, publicSlug]);

  const handleToggleTrust = async () => {
    if (!accessToken || !activeOrg || !report) return;
    try {
      const res = await apiRequest('/api/report/trust-toggle', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { enabled: !report.trustPageEnabled },
      });
      setReport({
        ...report,
        trustPageEnabled: res.trustPageEnabled,
        trustSlug: res.trustSlug,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update Trust Link.');
    }
  };

  const handleCopyTrustLink = async () => {
    if (!report?.trustSlug) return;
    await navigator.clipboard.writeText(`${window.location.origin}/trust/${report.trustSlug}`);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="sq-app-wrapper">
      <div className="sq-app-container">
        {!publicSlug && (
          <div className="sq-app-subnav sq-no-print">
            <div className="sq-app-tabs">
              <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-connect')}>
                Connect AWS
              </button>
              <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-dashboard')}>
                Dashboard
              </button>
              <button type="button" className="sq-app-tab active" onClick={() => onNavigate('app-report')}>
                Trust Report
              </button>
            </div>
            {user && (
              <button type="button" className="sq-app-btn-secondary" onClick={signOut}>
                Sign Out
              </button>
            )}
          </div>
        )}

        {!publicSlug && (
          <div className="sq-app-head sq-no-print">
            <div>
              <h1>Buyer Security Summary</h1>
              <p className="sq-app-muted">
                Unbranded 2-page PDF security summary and shareable Trust Link for enterprise buyers.
              </p>
            </div>
            {report && (
              <button type="button" className="sq-app-btn-primary" onClick={() => window.print()}>
                <Printer size={15} />
                <span>Export 2-Page PDF</span>
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="sq-app-alert sq-app-alert-warn">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {report && (
          <>
            {!publicSlug && (
              <section className="sq-app-card sq-no-print">
                <h2><Share2 size={17} /> Shareable Trust Page</h2>
                {report.trustPageAvailable ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <strong>Status: {report.trustPageEnabled ? 'Live' : 'Disabled'}</strong>
                      {report.trustSlug && (
                        <div className="sq-app-muted">{window.location.origin}/trust/{report.trustSlug}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button type="button" className="sq-app-btn-secondary" onClick={handleToggleTrust}>
                        {report.trustPageEnabled ? 'Disable Link' : 'Enable Trust Link'}
                      </button>
                      {report.trustPageEnabled && (
                        <button type="button" className="sq-app-btn-secondary" onClick={handleCopyTrustLink}>
                          {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="sq-app-muted">
                    <Lock size={14} /> Live hosted Trust Pages and 12-month audit evidence exports are available on the Scale ($399/mo) plan.
                  </p>
                )}
              </section>
            )}

            <section className="sq-app-card sq-print-page">
              <span className="sq-app-label">Security Posture Summary · Page 1 of 2</span>
              <h2>{report.organizationName} — AWS Security Summary</h2>
              <p className="sq-app-muted">
                {report.lastScannedAt
                  ? `Last verified: ${new Date(report.lastScannedAt).toLocaleString()}`
                  : 'Pending initial scan'}{' '}
                · Aligned with SOC 2 Trust Services Criteria &amp; CIS AWS Foundations Benchmark v7.1.0
              </p>

              <div className="sq-app-score-grid">
                <div className="sq-app-box">
                  <span className="sq-app-label">Securiq Score</span>
                  <div className="sq-app-score-value">{report.securiqScore}/100</div>
                </div>
                <div className="sq-app-box">
                  <span className="sq-app-label">Controls Passing</span>
                  <div className="sq-app-metric sq-metric-green">{report.breakdown.passedChecks}</div>
                </div>
                <div className="sq-app-box">
                  <span className="sq-app-label">Open Findings</span>
                  <div className="sq-app-metric sq-metric-amber">{report.breakdown.failedChecks}</div>
                </div>
              </div>
            </section>

            <section className="sq-app-card">
              <span className="sq-app-label">Control Alignment Matrix · Page 2 of 2</span>
              <h2>Seed Top 10 AWS Controls</h2>
              <div className="sq-app-table-wrap">
                <table className="sq-app-table">
                  <thead>
                    <tr>
                      <th>Check</th>
                      <th>Control</th>
                      <th>SOC 2</th>
                      <th>CIS</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.controls.map((c) => (
                      <tr key={c.ruleId}>
                        <td><code>{c.ruleId}</code></td>
                        <td>{c.title}</td>
                        <td>{c.soc2.join(', ')}</td>
                        <td>{c.cis}</td>
                        <td><code>{c.status}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
