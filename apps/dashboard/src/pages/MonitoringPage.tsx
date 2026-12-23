import { useEffect, useState } from 'react';
import { Activity, AlertCircle, Download, Pause, Play, Radio, RefreshCw } from 'lucide-react';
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
  active: 'Active (Real-Time EventBridge + Reconciliation)',
  reconciliation_only: 'Reconciliation Only (EventBridge Not Configured)',
  degraded: 'Degraded',
  paused: 'Paused',
  connection_error: 'Connection Error',
};

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (import.meta.env.PROD ? 'https://securiq-backend.onrender.com' : 'http://localhost:6002');

export default function MonitoringPage() {
  const { accessToken, activeOrg } = useAuth();
  const [accounts, setAccounts] = useState<AccountHealth[]>([]);
  const [events, setEvents] = useState<MonitoringEventRow[]>([]);
  const [error, setError] = useState('');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);

  const isScale = activeOrg?.plan_tier === 'scale';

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
    void loadHealth();
  }, [accessToken, activeOrg?.id]);

  // Connect to Scale-only real-time SSE monitoring stream
  useEffect(() => {
    if (!accessToken || !activeOrg || !isScale) {
      setStreamConnected(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function connectStream() {
      try {
        const res = await fetch(`${API_BASE}/api/monitoring/stream`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'x-org-id': activeOrg!.id,
          },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          if (active) setStreamConnected(false);
          return;
        }
        if (active) setStreamConnected(true);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (active) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            if (frame.includes('event: monitoring_event') || frame.includes('event: reconciliation_completed')) {
              void loadHealth();
            }
          }
        }
      } catch {
        if (active) setStreamConnected(false);
      }
    }

    void connectStream();
    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, activeOrg?.id, isScale]);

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

  const handleToggleMode = async (acct: AccountHealth) => {
    if (!accessToken || !activeOrg) return;
    const nextMode = acct.monitoring_status === 'paused' ? 'active' : 'paused';
    setTogglingId(acct.id);
    try {
      await apiRequest('/api/monitoring/mode', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { awsAccountId: acct.id, mode: nextMode },
      });
      await loadHealth();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update monitoring mode.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDownloadEventBridgeTemplate = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const res = await fetch(`${API_BASE}/api/monitoring/eventbridge-template`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-org-id': activeOrg.id,
        },
      });
      if (!res.ok) {
        setError('Unable to download EventBridge CloudFormation template.');
        return;
      }
      const yaml = await res.text();
      const blob = new Blob([yaml], { type: 'text/yaml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'securiq-scale-eventbridge.yaml';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download EventBridge template.');
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head-row" style={{ marginBottom: '1rem' }}>
          <div className="sq-page-head" style={{ marginBottom: 0 }}>
            <h1>Continuous Monitoring &amp; Real-Time Stream</h1>
            <p className="sq-muted">
              Scale-exclusive real-time EventBridge CloudTrail ingestion, live SSE updates, and automated reconciliation.
            </p>
          </div>
          {isScale && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                className="sq-plan-badge"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: streamConnected ? 'rgba(16, 185, 129, 0.4)' : undefined,
                  color: streamConnected ? '#34d399' : undefined,
                }}
              >
                <Radio size={12} />
                {streamConnected ? 'LIVE STREAM CONNECTED' : 'STREAM CONNECTING'}
              </span>
              <button
                type="button"
                className="sq-btn-ghost"
                onClick={() => void handleDownloadEventBridgeTemplate()}
              >
                <Download size={14} />
                <span>EventBridge Template</span>
              </button>
            </div>
          )}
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
                {isScale && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="sq-btn-ghost"
                      onClick={() => void handleToggleMode(acct)}
                      disabled={togglingId === acct.id}
                    >
                      {acct.monitoring_status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
                      <span>{acct.monitoring_status === 'paused' ? 'Resume' : 'Pause'}</span>
                    </button>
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
                )}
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
              No EventBridge events ingested yet. Download the Scale EventBridge CloudFormation template above and deploy it in your AWS account to stream CloudTrail Management Events to <code className="sq-mono">/api/monitoring/events/ingest</code> in real time.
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
