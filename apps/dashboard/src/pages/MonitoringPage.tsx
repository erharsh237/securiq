import { useEffect, useState } from 'react';
import { Activity, AlertCircle, RefreshCw } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface AccountHealth {
  id: string;
  alias: string;
  aws_account_id: string;
  monitoring_mode: string;
  monitoring_status: string;
  event_bus_configured: boolean;
  last_event_at: string | null;
  last_reconciliation_at: string | null;
  last_error: string | null;
}

interface MonitoringEventRow {
  id: string;
  event_source: string;
  event_name: string;
  region: string;
  actor_identity?: string | null;
  plain_english_summary?: string | null;
  processing_status: string;
  received_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Active (Event-Driven + Reconciliation)',
  reconciliation_only: 'Reconciliation Only (EventBridge Not Configured)',
  degraded: 'Degraded',
  paused: 'Paused',
  connection_error: 'Connection Error',
};

export default function MonitoringPage() {
  const { accessToken, activeOrg } = useAuth();
  const [accounts, setAccounts] = useState<AccountHealth[]>([]);
  const [events, setEvents] = useState<MonitoringEventRow[]>([]);
  const [error, setError] = useState('');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);

  const loadHealth = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const res = await apiRequest<{
        accounts: AccountHealth[];
        recentEvents: MonitoringEventRow[];
      }>('/api/monitoring/health', { token: accessToken, orgId: activeOrg.id });
      setAccounts(res.accounts || []);
      setEvents(res.recentEvents || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load monitoring health.');
    }
  };

  useEffect(() => {
    loadHealth();
  }, [accessToken, activeOrg?.id]);

  const handleReconcile = async (id: string) => {
    if (!accessToken || !activeOrg) return;
    setReconcilingId(id);
    try {
      await apiRequest('/api/monitoring/reconcile', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { awsAccountId: id },
      });
      await loadHealth();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reconciliation failed.');
    } finally {
      setReconcilingId(null);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Continuous Monitoring &amp; Freshness</h1>
          <p className="sq-muted">
            Honest observation status per AWS account—tracking EventBridge event ingestion and periodic reconciliation.
          </p>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="sq-stats-grid">
          {accounts.map((acct) => (
            <section key={acct.id} className="sq-card">
              <div className="sq-page-head-row">
                <div>
                  <h2>{acct.alias}</h2>
                  <p className="sq-mono sq-muted">{acct.aws_account_id || 'Pending ID'}</p>
                </div>
                <button
                  type="button"
                  className="sq-btn-ghost"
                  onClick={() => handleReconcile(acct.id)}
                  disabled={reconcilingId === acct.id}
                >
                  <RefreshCw size={14} />
                  <span>{reconcilingId === acct.id ? 'Running...' : 'Reconcile'}</span>
                </button>
              </div>
              <p style={{ marginTop: '0.5rem' }}>
                <strong>Status:</strong>{' '}
                {STATUS_LABELS[acct.monitoring_status] || acct.monitoring_status}
              </p>
              <p className="sq-muted">
                Last Event: {acct.last_event_at ? new Date(acct.last_event_at).toLocaleString() : 'Not configured / none received'}
              </p>
              <p className="sq-muted">
                Last Reconciliation: {acct.last_reconciliation_at ? new Date(acct.last_reconciliation_at).toLocaleString() : 'Never'}
              </p>
              {acct.last_error && (
                <p style={{ color: '#f87171', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                  {acct.last_error}
                </p>
              )}
            </section>
          ))}
        </div>

        <section className="sq-card" style={{ marginTop: '1.5rem' }}>
          <h2><Activity size={18} /> Recent Ingested Cloud Events</h2>
          {events.length === 0 ? (
            <p className="sq-muted">
              No EventBridge events ingested yet. Configure an AWS EventBridge rule forwarding CloudTrail Management Events to <code className="sq-mono">/api/monitoring/events/ingest</code> to enable event-driven evaluation.
            </p>
          ) : (
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Who Changed What</th>
                    <th>Source / Event</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td>{ev.plain_english_summary || ev.actor_identity || `${ev.event_name}`}</td>
                      <td className="sq-mono">{ev.event_source} · {ev.event_name}</td>
                      <td>{ev.region}</td>
                      <td>{ev.processing_status}</td>
                      <td className="sq-muted">{new Date(ev.received_at).toLocaleString()}</td>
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
