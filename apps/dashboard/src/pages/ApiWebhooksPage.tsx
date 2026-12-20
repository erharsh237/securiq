import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Webhook, Copy, Check, Trash2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

interface WebhookEndpointRow {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  created_at: string;
}

interface WebhookDeliveryRow {
  id: string;
  event_type: string;
  status_code: number | null;
  success: boolean;
  response_summary: string | null;
  created_at: string;
}

export default function ApiWebhooksPage() {
  const { accessToken, activeOrg } = useAuth();
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [endpoints, setEndpoints] = useState<WebhookEndpointRow[]>([]);
  const [deliveries, setDeliveries] = useState<WebhookDeliveryRow[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [revealedSecret, setRevealedSecret] = useState<{ label: string; value: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const [keysRes, hooksRes] = await Promise.all([
        apiRequest<{ apiKeys: ApiKeyRow[] }>('/api/api-keys', { token: accessToken, orgId: activeOrg.id }),
        apiRequest<{ endpoints: WebhookEndpointRow[]; deliveries: WebhookDeliveryRow[] }>('/api/webhooks', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
      ]);
      setKeys(keysRes.apiKeys || []);
      setEndpoints(hooksRes.endpoints || []);
      setDeliveries(hooksRes.deliveries || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load API & Webhooks.');
    }
  };

  useEffect(() => {
    loadData();
  }, [accessToken, activeOrg?.id]);

  const handleCreateKey = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg || !newKeyName.trim()) return;
    setError('');
    try {
      const res = await apiRequest<{ apiKey: { rawKey: string } }>('/api/api-keys', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { name: newKeyName.trim() },
      });
      setRevealedSecret({ label: 'API Key (copy now — shown once)', value: res.apiKey.rawKey });
      setNewKeyName('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create API key.');
    }
  };

  const handleRevokeKey = async (id: string) => {
    if (!accessToken || !activeOrg) return;
    try {
      await apiRequest(`/api/api-keys/${id}`, {
        method: 'DELETE',
        token: accessToken,
        orgId: activeOrg.id,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not revoke API key.');
    }
  };

  const handleCreateWebhook = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg || !newWebhookUrl.trim()) return;
    setError('');
    try {
      const res = await apiRequest<{ signingSecret: string }>('/api/webhooks', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: {
          url: newWebhookUrl.trim(),
          events: ['finding.created', 'finding.resolved', 'scan.completed', 'scan.failed'],
        },
      });
      setRevealedSecret({ label: 'Webhook Signing Secret (copy now — shown once)', value: res.signingSecret });
      setNewWebhookUrl('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add webhook endpoint.');
    }
  };

  const handleCopy = async () => {
    if (!revealedSecret) return;
    await navigator.clipboard.writeText(revealedSecret.value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>API Keys &amp; Webhooks</h1>
          <p className="sq-muted">
            Scale plan integration hub: manage SHA-256 hashed REST API keys (<code>/api/v1/*</code>) and signed HTTPS webhooks.
          </p>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {revealedSecret && (
          <section className="sq-card" style={{ borderColor: '#f97316' }}>
            <div className="sq-page-head-row">
              <strong>{revealedSecret.label}</strong>
              <button type="button" className="sq-copy-btn" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <code className="sq-mono" style={{ wordBreak: 'break-all', marginTop: '0.5rem', display: 'block' }}>
              {revealedSecret.value}
            </code>
          </section>
        )}

        <section className="sq-card">
          <h2><KeyRound size={17} /> API Keys</h2>
          <form onSubmit={handleCreateKey} className="sq-row" style={{ gap: '0.75rem', marginBottom: '1rem' }}>
            <input
              type="text"
              className="sq-input"
              placeholder="Key name (e.g. Internal SIEM)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              required
              style={{ flex: 1 }}
            />
            <button type="submit" className="sq-btn-primary">Generate API Key</button>
          </form>
          {keys.length === 0 ? (
            <p className="sq-muted">No API keys created yet.</p>
          ) : (
            <div className="sq-history-list">
              {keys.map((k) => (
                <div key={k.id} className="sq-history-row">
                  <div>
                    <strong>{k.name}</strong>{' '}
                    <code className="sq-mono">{k.key_prefix}</code>
                    {k.revoked_at && <span className="sq-plan-badge" style={{ marginLeft: '0.5rem' }}>REVOKED</span>}
                  </div>
                  {!k.revoked_at && (
                    <button type="button" className="sq-btn-ghost" onClick={() => handleRevokeKey(k.id)}>
                      <Trash2 size={14} /> Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="sq-card">
          <h2><Webhook size={17} /> Outgoing Webhooks</h2>
          <form onSubmit={handleCreateWebhook} className="sq-row" style={{ gap: '0.75rem', marginBottom: '1rem' }}>
            <input
              type="url"
              className="sq-input"
              placeholder="https://your-app.com/webhooks/securiq"
              value={newWebhookUrl}
              onChange={(e) => setNewWebhookUrl(e.target.value)}
              required
              style={{ flex: 1 }}
            />
            <button type="submit" className="sq-btn-primary">Add Endpoint</button>
          </form>
          {endpoints.length === 0 ? (
            <p className="sq-muted">No webhook endpoints configured yet.</p>
          ) : (
            <div className="sq-history-list">
              {endpoints.map((ep) => (
                <div key={ep.id} className="sq-history-row">
                  <code className="sq-mono">{ep.url}</code>
                  <span className="sq-muted">{(ep.events || []).join(', ')}</span>
                </div>
              ))}
            </div>
          )}
          {deliveries.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <div className="sq-label">Recent Deliveries</div>
              <div className="sq-history-list">
                {deliveries.slice(0, 10).map((d) => (
                  <div key={d.id} className="sq-history-row">
                    <span>{d.event_type}</span>
                    <span className="sq-muted">{d.success ? `OK (${d.status_code})` : d.response_summary || 'Failed'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
