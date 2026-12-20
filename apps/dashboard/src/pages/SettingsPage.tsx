import { useState, type FormEvent } from 'react';
import { Download, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function SettingsPage() {
  const { user, accessToken, activeOrg, signOut } = useAuth();
  const [confirmEmail, setConfirmEmail] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleExportData = async () => {
    if (!accessToken) return;
    setExporting(true);
    setError('');
    try {
      const data = await apiRequest<Record<string, unknown>>('/api/account/export', {
        token: accessToken,
      });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `securiq-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Personal data export downloaded.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to export personal data.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setDeleting(true);
    setError('');
    setStatusMsg('');
    try {
      await apiRequest('/api/account', {
        method: 'DELETE',
        token: accessToken,
        body: { confirmEmail: confirmEmail.trim(), confirmPhrase: confirmPhrase.trim() },
      });
      await signOut();
      window.location.href = '/login';
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete account.');
      setDeleting(false);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Organization, Account &amp; Privacy Settings</h1>
          <p className="sq-muted">
            Manage workspace details, export your personal data, or request permanent account erasure.
          </p>
        </div>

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

        <div className="sq-connect-grid">
          <section className="sq-card">
            <h2>Workspace</h2>
            <p><strong>Name:</strong> {activeOrg?.name || '—'}</p>
            <p><strong>Slug:</strong> <code className="sq-mono">{activeOrg?.slug || '—'}</code></p>
            <p><strong>Plan Tier:</strong> {(activeOrg?.plan_tier || 'free').toUpperCase()}</p>
          </section>

          <section className="sq-card">
            <h2>User Account &amp; Data Portability</h2>
            <p><strong>Email:</strong> {user?.email || '—'}</p>
            <p><strong>Role:</strong> {String(user?.user_metadata?.role || 'Owner')}</p>
            <div style={{ marginTop: '0.75rem' }}>
              <button
                type="button"
                className="sq-btn-ghost"
                onClick={handleExportData}
                disabled={exporting}
              >
                <Download size={14} />
                <span>{exporting ? 'Preparing Export...' : 'Export Personal Data (JSON)'}</span>
              </button>
            </div>
          </section>
        </div>

        <section className="sq-card" style={{ borderColor: 'rgba(239, 68, 68, 0.35)' }}>
          <h2 style={{ color: '#fca5a5' }}><Trash2 size={18} /> Delete Account &amp; Personal Data</h2>
          <p className="sq-muted">
            Deleting your account permanently removes your profile and authentication record. If you are the sole member of a workspace, its AWS connections, scan runs, findings, and website audits are also permanently deleted. Shared workspaces belonging to other teammates are preserved.
          </p>
          <form onSubmit={handleDeleteAccount} className="sq-form-stack" style={{ maxWidth: '460px', marginTop: '0.75rem' }}>
            <div>
              <label htmlFor="del-email" className="sq-label">Confirm your account email</label>
              <input
                id="del-email"
                type="email"
                className="sq-input"
                placeholder={user?.email || 'you@company.com'}
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="del-phrase" className="sq-label">Type <code className="sq-mono">DELETE MY ACCOUNT</code></label>
              <input
                id="del-phrase"
                type="text"
                className="sq-input sq-mono"
                placeholder="DELETE MY ACCOUNT"
                value={confirmPhrase}
                onChange={(e) => setConfirmPhrase(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="sq-btn-primary"
              disabled={deleting}
              style={{ background: '#dc2626' }}
            >
              {deleting ? 'Deleting Account...' : 'Permanently Delete My Account'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
