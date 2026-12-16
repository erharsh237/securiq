import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function SlackIntegrationPage() {
  const { accessToken, activeOrg } = useAuth();
  const [webhookUrl, setWebhookUrl] = useState('');
  const [configured, setConfigured] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const planTier = activeOrg?.plan_tier || 'free';
  const locked = planTier === 'free';

  useEffect(() => {
    if (!accessToken || !activeOrg) return;
    apiRequest<{ slackConfigured: boolean }>('/api/organizations/settings', {
      token: accessToken,
      orgId: activeOrg.id,
    })
      .then((res) => setConfigured(res.slackConfigured))
      .catch(() => undefined);
  }, [accessToken, activeOrg?.id]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setError('');
    setStatusMsg('');
    try {
      const res = await apiRequest<{ slackConfigured: boolean }>('/api/organizations/settings', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { slackWebhookUrl: webhookUrl },
      });
      setConfigured(res.slackConfigured);
      setStatusMsg('Slack CRITICAL regression webhook saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save Slack webhook.');
    }
  };

  const handleTest = async () => {
    if (!accessToken || !activeOrg) return;
    setError('');
    setStatusMsg('');
    try {
      await apiRequest('/api/organizations/slack-test', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
      });
      setStatusMsg('Test alert delivered to Slack.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send Slack test alert.');
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Slack Regression Alerts</h1>
          <p className="sq-muted">
            Receive Slack notifications only when newly introduced CRITICAL findings are detected.
          </p>
        </div>

        {locked && (
          <div className="sq-alert sq-alert-warn">
            <Lock size={16} />
            <span>Slack CRITICAL regression alerts require Seed ($149/mo) or Scale ($399/mo).</span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Upgrade to Seed
            </Link>
          </div>
        )}

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {statusMsg && (
          <div className="sq-alert sq-alert-success">
            <CheckCircle2 size={16} />
            <span>{statusMsg}</span>
          </div>
        )}

        <section className="sq-card" style={{ maxWidth: '600px' }}>
          <h2><MessageSquare size={18} /> Webhook Configuration</h2>
          <p className="sq-muted">Status: {configured ? 'Connected' : 'Not configured'}</p>
          <form onSubmit={handleSave} className="sq-form-stack">
            <input
              type="url"
              className="sq-input sq-mono"
              placeholder="https://hooks.slack.com/services/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              disabled={locked}
            />
            <div className="sq-row" style={{ gap: '0.75rem' }}>
              <button type="submit" className="sq-btn-primary" disabled={locked}>
                Save Webhook
              </button>
              <button type="button" className="sq-btn-ghost" disabled={locked || !configured} onClick={handleTest}>
                Send Test Alert
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
