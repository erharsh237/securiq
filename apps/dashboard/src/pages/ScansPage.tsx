import { useEffect, useState } from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import ScanButton from '../components/ScanButton';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface ScanRow {
  id: string;
  trigger_type: string;
  status: string;
  securiq_score: number | null;
  started_at: string;
  completed_at: string | null;
}

export default function ScansPage() {
  const { accessToken, activeOrg } = useAuth();
  const [scans, setScans] = useState<ScanRow[]>([]);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const loadScans = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const [hist, findings] = await Promise.all([
        apiRequest<{ scans: ScanRow[] }>('/api/scan/history', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
        apiRequest<{ account?: { id: string }; freeCooldownUntil?: string | null }>('/api/findings', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
      ]);
      setScans(hist.scans || []);
      setAccountId(findings.account?.id || null);
      setCooldownUntil(findings.freeCooldownUntil || null);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load scan history.');
    }
  };

  useEffect(() => {
    loadScans();
  }, [accessToken, activeOrg?.id]);

  const handleScan = async () => {
    if (!accessToken || !activeOrg || !accountId) return;
    setScanning(true);
    try {
      await apiRequest('/api/scan', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { awsAccountId: accountId },
      });
      await loadScans();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const planTier = activeOrg?.plan_tier || 'free';

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head sq-page-head-row">
          <div>
            <h1>Scans &amp; History</h1>
            <p className="sq-muted">
              {planTier === 'free'
                ? 'Free plan: 1 manual scan per 30 days.'
                : 'Daily automated reconciliation active + unlimited manual scans.'}
            </p>
          </div>
          {accountId && (
            <ScanButton loading={scanning} disabled={Boolean(cooldownUntil)} onClick={handleScan} />
          )}
        </div>

        {cooldownUntil && (
          <div className="sq-alert sq-alert-warn">
            <Clock size={16} />
            <span>
              Next Free manual scan unlocks on <strong>{new Date(cooldownUntil).toLocaleDateString()}</strong>.
            </span>
          </div>
        )}

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <section className="sq-card">
          {scans.length === 0 ? (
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
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((s) => (
                    <tr key={s.id}>
                      <td>{new Date(s.started_at).toLocaleString()}</td>
                      <td>{s.trigger_type}</td>
                      <td>{s.status}</td>
                      <td className="sq-mono">{s.securiq_score ?? '—'}</td>
                      <td className="sq-muted">
                        {s.completed_at ? new Date(s.completed_at).toLocaleString() : 'Running'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
