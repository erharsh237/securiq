import { useEffect, useState } from 'react';
import { X, Copy, Check, RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import type { FindingItem } from './FindingsTable';
import SeverityBadge from './SeverityBadge';

interface FixResponse {
  findingId: string;
  ruleId: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  soc2: string[];
  cis: string;
  resourceArn: string;
  region: string;
  status: string;
  remediation: {
    summary: string;
    terraformHcl: string;
    awsCli: string;
    readOnlyNotice: string;
  };
}

export default function FixDrawer({
  finding,
  accessToken,
  orgId,
  onClose,
  onVerified,
}: {
  finding: FindingItem | null;
  accessToken: string | null;
  orgId: string | null;
  onClose: () => void;
  onVerified: () => void;
}) {
  const [data, setData] = useState<FixResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState<'hcl' | 'cli' | 'proof' | null>(null);
  const [verifyMsg, setVerifyMsg] = useState('');
  const [verifiedProof, setVerifiedProof] = useState<{
    timestamp: string;
    score: number;
    ruleId: string;
    resourceArn: string;
  } | null>(null);

  useEffect(() => {
    if (!finding || !accessToken || !orgId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setVerifyMsg('');
    setVerifiedProof(null);
    setData(null);

    apiRequest<FixResponse>(`/api/fix/${finding.id}`, {
      token: accessToken,
      orgId,
    })
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load remediation.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [finding?.id, accessToken, orgId]);

  if (!finding) return null;

  const handleCopy = async (text: string, which: 'hcl' | 'cli' | 'proof') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(which);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleVerifyFix = async () => {
    setVerifying(true);
    setError('');
    setVerifyMsg('');
    try {
      const res = await apiRequest<{ score: number }>(`/api/fix/${finding.id}/verify`, {
        method: 'POST',
        token: accessToken,
        orgId,
      });
      setVerifyMsg(`Targeted re-scan complete. Updated Securiq Score: ${res.score}/100.`);
      setVerifiedProof({
        timestamp: new Date().toISOString(),
        score: res.score,
        ruleId: finding.ruleId,
        resourceArn: data?.resourceArn || finding.resourceArn || 'aws-resource',
      });
      onVerified();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verify Fix re-scan failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="sq-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fix-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="sq-drawer-panel">
        <div className="sq-drawer-header">
          <div>
            <span className="sq-mono sq-drawer-rule">{finding.ruleId}</span>
            <h2 id="fix-drawer-title">{finding.title}</h2>
          </div>
          <button
            type="button"
            className="sq-icon-btn"
            aria-label="Close Fix Drawer"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sq-drawer-meta">
          <SeverityBadge severity={finding.severity} />
          <span>SOC 2 {finding.soc2.join(', ')}</span>
          <span>{finding.cis}</span>
          <span>Region: {finding.region}</span>
        </div>

        <div className="sq-drawer-arn-box">
          <span className="sq-label">Affected AWS Resource</span>
          <code className="sq-mono">{finding.resourceArn}</code>
        </div>

        {loading && <p className="sq-muted">Loading remediation instructions...</p>}

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {verifyMsg && (
          <div className="sq-alert sq-alert-success">
            <ShieldCheck size={16} />
            <span>{verifyMsg}</span>
          </div>
        )}

        {data && (
          <>
            <p className="sq-drawer-summary">{data.remediation.summary}</p>
            <p className="sq-readonly-note">{data.remediation.readOnlyNotice}</p>

            <div className="sq-snippet-block">
              <div className="sq-snippet-header">
                <span>Terraform HCL</span>
                <button
                  type="button"
                  className="sq-copy-btn"
                  onClick={() => handleCopy(data.remediation.terraformHcl, 'hcl')}
                >
                  {copiedField === 'hcl' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedField === 'hcl' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="sq-code-pre">
                <code>{data.remediation.terraformHcl}</code>
              </pre>
            </div>

            <div className="sq-snippet-block">
              <div className="sq-snippet-header">
                <span>AWS CLI</span>
                <button
                  type="button"
                  className="sq-copy-btn"
                  onClick={() => handleCopy(data.remediation.awsCli, 'cli')}
                >
                  {copiedField === 'cli' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedField === 'cli' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="sq-code-pre">
                <code>{data.remediation.awsCli}</code>
              </pre>
            </div>

            <div className="sq-drawer-actions">
              <button
                type="button"
                className="sq-btn-primary"
                disabled={verifying}
                onClick={handleVerifyFix}
              >
                <RefreshCw size={15} className={verifying ? 'sq-spin' : ''} />
                <span>{verifying ? 'Verifying Resource...' : 'Verify Fix'}</span>
              </button>
            </div>

            {verifiedProof && (
              <div
                style={{
                  marginTop: '0.85rem',
                  padding: '0.85rem',
                  borderRadius: '0.75rem',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  background: 'rgba(16, 185, 129, 0.08)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: '#10b981' }}>
                    <ShieldCheck size={15} />
                    <span>Verification Proof Recorded</span>
                  </span>
                  <button
                    type="button"
                    className="sq-copy-btn"
                    onClick={() =>
                      handleCopy(
                        `Securiq Verified Re-Scan Proof\nRule: ${verifiedProof.ruleId}\nResource: ${verifiedProof.resourceArn}\nUpdated Securiq Score: ${verifiedProof.score}/100\nVerified At (UTC): ${verifiedProof.timestamp}`,
                        'proof'
                      )
                    }
                  >
                    {copiedField === 'proof' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedField === 'proof' ? 'Copied' : 'Copy Proof'}</span>
                  </button>
                </div>
                <p className="sq-muted sq-small" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
                  {verifiedProof.ruleId} re-checked at {new Date(verifiedProof.timestamp).toLocaleString()} · Score {verifiedProof.score}/100
                </p>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
