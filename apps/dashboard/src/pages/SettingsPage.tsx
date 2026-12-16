import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function SettingsPage() {
  const { user, activeOrg } = useAuth();

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Organization &amp; Account Settings</h1>
          <p className="sq-muted">Manage workspace details and authenticated user identity.</p>
        </div>

        <div className="sq-connect-grid">
          <section className="sq-card">
            <h2>Workspace</h2>
            <p><strong>Name:</strong> {activeOrg?.name || '—'}</p>
            <p><strong>Slug:</strong> <code className="sq-mono">{activeOrg?.slug || '—'}</code></p>
            <p><strong>Plan Tier:</strong> {(activeOrg?.plan_tier || 'free').toUpperCase()}</p>
          </section>

          <section className="sq-card">
            <h2>User Account</h2>
            <p><strong>Email:</strong> {user?.email || '—'}</p>
            <p><strong>Role:</strong> {String(user?.user_metadata?.role || 'Owner')}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
