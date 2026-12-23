import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileText,
  Plug,
  Shield,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

type SettingsSection =
  | 'general'
  | 'members'
  | 'security'
  | 'aws'
  | 'notifications'
  | 'integrations'
  | 'monitoring'
  | 'audit'
  | 'retention'
  | 'danger';

interface WorkspaceOverview {
  role: 'owner' | 'admin' | 'member';
  planTier: 'seed' | 'scale';
  entitlements: {
    maxAwsAccounts: number;
    automatedScanning: boolean;
    slackAlerts: boolean;
    emailSecurityAlerts: boolean;
    evidenceHistoryDays: number;
  };
  general: {
    id: string;
    name: string;
    slug: string;
    companyName: string;
    companyWebsite: string;
    industry: string;
    companySize: string;
    country: string;
    timezone: string;
    logoDataUrl: string;
    createdAt: string;
  };
  securityPolicy: {
    mfaRequired: boolean;
    sessionTimeoutMinutes: number;
    authProvider: string;
  };
  awsAccounts: Array<{
    id: string;
    alias: string;
    aws_account_id: string;
    role_arn: string;
    status: string;
    monitoring_status: string;
    last_scanned_at: string | null;
    last_error: string | null;
  }>;
  invitations: Array<{
    id: string;
    email: string;
    role: string;
    status: string;
    expires_at: string;
  }>;
  integrations: Array<{
    id: string;
    name: string;
    description: string;
    connected: boolean;
    requiresPlan: 'seed' | 'scale';
  }>;
  notificationPreferences: {
    email_enabled: boolean;
    slack_enabled: boolean;
    in_app_enabled: boolean;
    critical_alerts: boolean;
    high_alerts: boolean;
    resolved_alerts: boolean;
    regression_alerts: boolean;
    scan_failed_alerts: boolean;
  } | null;
  monitoringPreferences: {
    default_regions: string[];
    enabled_categories: string[];
    min_severity: 'critical' | 'high' | 'medium' | 'low';
    suppressed_rules: string[];
  };
  auditLogs: Array<{
    id: string;
    actor_user_id: string | null;
    action: string;
    resource_type: string;
    resource_id: string | null;
    created_at: string;
  }>;
  retention: {
    evidenceHistoryDays: number;
    planTier: 'seed' | 'scale';
  };
}

interface MemberRow {
  id: string;
  userId: string;
  email: string;
  fullName: string | null;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  isCurrentUser: boolean;
}

const SECTIONS: Array<{ id: SettingsSection; label: string; icon: typeof Building2 }> = [
  { id: 'general', label: 'General', icon: Building2 },
  { id: 'members', label: 'Members & Roles', icon: Users },
  { id: 'security', label: 'Security & Access', icon: Shield },
  { id: 'aws', label: 'AWS Account Management', icon: Cloud },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'monitoring', label: 'Monitoring Preferences', icon: Sliders },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
  { id: 'retention', label: 'Data & Retention', icon: Database },
  { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
];

export default function SettingsPage() {
  const { user, accessToken, activeOrg, refreshOrganizations, signOut } = useAuth();
  const [section, setSection] = useState<SettingsSection>('general');
  const [overview, setOverview] = useState<WorkspaceOverview | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // General form
  const [generalForm, setGeneralForm] = useState({
    name: '',
    slug: '',
    companyName: '',
    companyWebsite: '',
    industry: '',
    companySize: '',
    country: 'India',
    timezone: 'Asia/Kolkata',
    logoDataUrl: '',
  });

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'analyst' | 'viewer'>('viewer');

  // Security policy form
  const [mfaRequired, setMfaRequired] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState(480);

  // Notification prefs form
  const [notifPrefs, setNotifPrefs] = useState({
    email_enabled: false,
    slack_enabled: false,
    in_app_enabled: true,
    critical_alerts: true,
    high_alerts: true,
    resolved_alerts: true,
    regression_alerts: true,
    scan_failed_alerts: true,
  });

  // Monitoring prefs form
  const [regionsInput, setRegionsInput] = useState('us-east-1');
  const [minSeverity, setMinSeverity] = useState<'critical' | 'high' | 'medium' | 'low'>('low');
  const [suppressedInput, setSuppressedInput] = useState('');

  // Audit filter
  const [auditFilter, setAuditFilter] = useState('');

  // Danger zone
  const [transferTarget, setTransferTarget] = useState('');
  const [confirmWorkspaceName, setConfirmWorkspaceName] = useState('');

  const loadSettings = async () => {
    if (!accessToken || !activeOrg) return;
    setLoading(true);
    try {
      const [ov, mem] = await Promise.all([
        apiRequest<WorkspaceOverview>('/api/workspace/overview', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
        apiRequest<{ members: MemberRow[] }>('/api/organizations/members', {
          token: accessToken,
          orgId: activeOrg.id,
        }),
      ]);
      setOverview(ov);
      setMembers(mem.members || []);
      setGeneralForm({
        name: ov.general.name,
        slug: ov.general.slug,
        companyName: ov.general.companyName,
        companyWebsite: ov.general.companyWebsite,
        industry: ov.general.industry,
        companySize: ov.general.companySize,
        country: ov.general.country,
        timezone: ov.general.timezone,
        logoDataUrl: ov.general.logoDataUrl,
      });
      setMfaRequired(ov.securityPolicy.mfaRequired);
      setSessionTimeout(ov.securityPolicy.sessionTimeoutMinutes);
      if (ov.notificationPreferences) {
        setNotifPrefs(ov.notificationPreferences);
      }
      setRegionsInput((ov.monitoringPreferences.default_regions || ['us-east-1']).join(', '));
      setMinSeverity(ov.monitoringPreferences.min_severity || 'low');
      setSuppressedInput((ov.monitoringPreferences.suppressed_rules || []).join(', '));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load workspace settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, [accessToken, activeOrg?.id]);

  const isAdmin = overview?.role === 'owner' || overview?.role === 'admin';
  const isOwner = overview?.role === 'owner';
  const isScale = overview?.planTier === 'scale';
  const route = (p: string) => (user?.id ? `/u/${user.id}${p}` : p);

  const handleLogoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Logo must be PNG, JPEG, or WebP.');
      return;
    }
    if (file.size > 140 * 1024) {
      setError('Logo file must be under 140KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setGeneralForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveGeneral = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      await apiRequest('/api/workspace/general', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: generalForm,
      });
      await refreshOrganizations();
      await loadSettings();
      setStatusMsg('General workspace settings saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save general settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleInviteMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      await apiRequest('/api/workspace/invitations', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { email: inviteEmail, role: inviteRole },
      });
      setInviteEmail('');
      await loadSettings();
      setStatusMsg('Workspace invitation created.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to invite member.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeInvite = async (id: string) => {
    if (!accessToken || !activeOrg) return;
    await apiRequest(`/api/workspace/invitations/${id}`, {
      method: 'DELETE',
      token: accessToken,
      orgId: activeOrg.id,
    });
    await loadSettings();
  };

  const handleSaveSecurity = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/workspace/security', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { mfaRequired, sessionTimeoutMinutes: Number(sessionTimeout) },
      });
      await loadSettings();
      setStatusMsg('Security policy updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update security policy.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotifications = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/organizations/notification-preferences', {
        method: 'PUT',
        token: accessToken,
        orgId: activeOrg.id,
        body: notifPrefs,
      });
      await loadSettings();
      setStatusMsg('Notification preferences saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update notification preferences.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMonitoringPrefs = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    try {
      const defaultRegions = regionsInput.split(',').map((s) => s.trim()).filter(Boolean);
      const suppressedRules = suppressedInput.split(',').map((s) => s.trim()).filter(Boolean);
      await apiRequest('/api/workspace/monitoring-preferences', {
        method: 'PUT',
        token: accessToken,
        orgId: activeOrg.id,
        body: {
          defaultRegions: defaultRegions.length ? defaultRegions : ['us-east-1'],
          enabledCategories: ['iam', 's3', 'ec2', 'rds', 'logging', 'encryption'],
          minSeverity,
          suppressedRules,
        },
      });
      await loadSettings();
      setStatusMsg('Security monitoring preferences saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update monitoring preferences.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportWorkspace = async () => {
    if (!accessToken || !activeOrg) return;
    const data = await apiRequest<Record<string, unknown>>('/api/workspace/export', {
      token: accessToken,
      orgId: activeOrg.id,
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `securiq-workspace-${overview?.general.slug || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Workspace data export downloaded.');
  };

  const handleTransferOwnership = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg || !transferTarget) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/workspace/transfer-ownership', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { targetUserId: transferTarget },
      });
      await refreshOrganizations();
      await loadSettings();
      setStatusMsg('Workspace ownership transferred.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to transfer ownership.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWorkspace = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/workspace', {
        method: 'DELETE',
        token: accessToken,
        orgId: activeOrg.id,
        body: { confirmName: confirmWorkspaceName },
      });
      await signOut();
      window.location.href = '/login';
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete workspace.');
      setBusy(false);
    }
  };

  const filteredLogs = (overview?.auditLogs || []).filter(
    (log) => !auditFilter || log.action.toLowerCase().includes(auditFilter.toLowerCase()) || log.resource_type.toLowerCase().includes(auditFilter.toLowerCase())
  );

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Workspace Settings</h1>
          <p className="sq-muted">
            Organization-level configuration, access control, AWS connections, notifications, audit logs, and governance.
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

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 250px) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          {/* Left Settings Section Navigation */}
          <aside className="sq-card" style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  className={active ? 'sq-nav-item active' : 'sq-nav-item'}
                  style={{
                    width: '100%',
                    border: active ? '1px solid rgba(56, 189, 248, 0.28)' : '1px solid transparent',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '0.86rem',
                    fontWeight: active ? 600 : 500,
                    background: active ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    color: s.id === 'danger' ? '#fca5a5' : active ? '#f8fafc' : '#cbd5e1',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s ease, color 0.15s ease',
                  }}
                >
                  <Icon size={15} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Content Area */}
          <div>
            {loading ? (
              <section className="sq-card"><p className="sq-muted">Loading workspace configuration…</p></section>
            ) : (
              <>
                {section === 'general' && (
                  <section className="sq-card">
                    <h2>General Workspace Settings</h2>
                    <p className="sq-muted">Workspace ID: <code className="sq-mono">{overview?.general.id}</code> · Created {overview?.general.createdAt ? new Date(overview.general.createdAt).toLocaleDateString() : '—'}</p>
                    <form onSubmit={(e) => void handleSaveGeneral(e)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
                      <div>
                        <label className="sq-label">Workspace Name</label>
                        <input className="sq-input" disabled={!isAdmin} value={generalForm.name} onChange={(e) => setGeneralForm({ ...generalForm, name: e.target.value })} required />
                      </div>
                      <div>
                        <label className="sq-label">Unique Slug</label>
                        <input className="sq-input sq-mono" disabled={!isAdmin} value={generalForm.slug} onChange={(e) => setGeneralForm({ ...generalForm, slug: e.target.value })} required />
                      </div>
                      <div>
                        <label className="sq-label">Company Name</label>
                        <input className="sq-input" disabled={!isAdmin} value={generalForm.companyName} onChange={(e) => setGeneralForm({ ...generalForm, companyName: e.target.value })} />
                      </div>
                      <div>
                        <label className="sq-label">Company Website</label>
                        <input className="sq-input" disabled={!isAdmin} value={generalForm.companyWebsite} onChange={(e) => setGeneralForm({ ...generalForm, companyWebsite: e.target.value })} />
                      </div>
                      <div>
                        <label className="sq-label">Country</label>
                        <input className="sq-input" disabled={!isAdmin} value={generalForm.country} onChange={(e) => setGeneralForm({ ...generalForm, country: e.target.value })} />
                      </div>
                      <div>
                        <label className="sq-label">Timezone</label>
                        <input className="sq-input" disabled={!isAdmin} value={generalForm.timezone} onChange={(e) => setGeneralForm({ ...generalForm, timezone: e.target.value })} />
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <label className="sq-label">Workspace Logo (PNG/JPEG/WebP, max 140KB)</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          {generalForm.logoDataUrl && <img src={generalForm.logoDataUrl} alt="Workspace logo" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />}
                          {isAdmin && <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoFile} />}
                        </div>
                      </div>
                      {isAdmin && (
                        <button type="submit" className="sq-btn-primary" disabled={busy} style={{ gridColumn: 'span 2', width: 'fit-content' }}>
                          Save General Settings
                        </button>
                      )}
                    </form>
                  </section>
                )}

                {section === 'members' && (
                  <section className="sq-card">
                    <div className="sq-page-head-row">
                      <h2>Members &amp; Roles</h2>
                      <Link to={route('/dashboard/team')} className="sq-btn-ghost">Open Full Team Console</Link>
                    </div>
                    {isAdmin && (
                      <form onSubmit={(e) => void handleInviteMember(e)} style={{ display: 'flex', gap: '8px', margin: '12px 0', flexWrap: 'wrap' }}>
                        <input type="email" className="sq-input" placeholder="teammate@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required />
                        <select className="sq-input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as 'admin' | 'analyst' | 'viewer')}>
                          <option value="admin">Admin</option>
                          <option value="analyst">Security Analyst</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button type="submit" className="sq-btn-primary" disabled={busy}>Send Invite</button>
                      </form>
                    )}
                    <div className="sq-table-wrap">
                      <table className="sq-table">
                        <thead><tr><th>Member</th><th>Role</th><th>Joined</th></tr></thead>
                        <tbody>
                          {members.map((m) => (
                            <tr key={m.id}>
                              <td>{m.fullName || m.email} <span className="sq-muted">({m.email})</span></td>
                              <td><span className="sq-plan-badge">{m.role.toUpperCase()}</span></td>
                              <td className="sq-muted">{new Date(m.joinedAt).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {(overview?.invitations || []).length > 0 && (
                      <div style={{ marginTop: '14px' }}>
                        <h3>Invitations</h3>
                        {overview!.invitations.map((inv) => (
                          <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                            <span>{inv.email} · {inv.role} · <strong>{inv.status}</strong></span>
                            {isAdmin && inv.status === 'pending' && (
                              <button type="button" className="sq-btn-ghost" onClick={() => void handleRevokeInvite(inv.id)}>Revoke</button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {section === 'security' && (
                  <section className="sq-card">
                    <h2>Security &amp; Access Policies</h2>
                    <p className="sq-muted">Authentication provider: {overview?.securityPolicy.authProvider}. Tokens are verified server-side on every API request.</p>
                    <form onSubmit={(e) => void handleSaveSecurity(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px', maxWidth: '420px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input type="checkbox" disabled={!isAdmin} checked={mfaRequired} onChange={(e) => setMfaRequired(e.target.checked)} />
                        <span>Require MFA for workspace administrators</span>
                      </label>
                      <div>
                        <label className="sq-label">Idle Session Timeout (minutes, 15–1440)</label>
                        <input type="number" min={15} max={1440} className="sq-input" disabled={!isAdmin} value={sessionTimeout} onChange={(e) => setSessionTimeout(Number(e.target.value))} />
                      </div>
                      {isAdmin && <button type="submit" className="sq-btn-primary" disabled={busy}>Save Security Policy</button>}
                    </form>
                  </section>
                )}

                {section === 'aws' && (
                  <section className="sq-card">
                    <div className="sq-page-head-row">
                      <h2>AWS Account Management ({overview?.awsAccounts.length || 0} / {overview?.entitlements.maxAwsAccounts || 3})</h2>
                      <Link to={route('/connect')} className="sq-btn-primary">Connect AWS Account</Link>
                    </div>
                    {(overview?.awsAccounts || []).length === 0 ? (
                      <p className="sq-muted" style={{ marginTop: '10px' }}>No AWS accounts connected yet.</p>
                    ) : (
                      <div className="sq-table-wrap" style={{ marginTop: '10px' }}>
                        <table className="sq-table">
                          <thead><tr><th>Alias</th><th>Account ID</th><th>Status</th><th>Last Scan</th></tr></thead>
                          <tbody>
                            {overview!.awsAccounts.map((a) => (
                              <tr key={a.id}>
                                <td>{a.alias}</td>
                                <td className="sq-mono">{a.aws_account_id}</td>
                                <td>{a.status}</td>
                                <td className="sq-muted">{a.last_scanned_at ? new Date(a.last_scanned_at).toLocaleString() : 'Never'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

                {section === 'notifications' && (
                  <section className="sq-card">
                    <h2>Notification Preferences</h2>
                    {!isScale && (
                      <p className="sq-muted">Automated Slack and Email security alerts require the Scale plan (₹32,999/mo). In-app notifications remain enabled.</p>
                    )}
                    <form onSubmit={(e) => void handleSaveNotifications(e)} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
                      <label><input type="checkbox" disabled={!isAdmin} checked={notifPrefs.in_app_enabled} onChange={(e) => setNotifPrefs({ ...notifPrefs, in_app_enabled: e.target.checked })} /> In-app notifications</label>
                      <label><input type="checkbox" disabled={!isAdmin || !isScale} checked={notifPrefs.email_enabled} onChange={(e) => setNotifPrefs({ ...notifPrefs, email_enabled: e.target.checked })} /> Automated Email security alerts (Scale)</label>
                      <label><input type="checkbox" disabled={!isAdmin || !isScale} checked={notifPrefs.slack_enabled} onChange={(e) => setNotifPrefs({ ...notifPrefs, slack_enabled: e.target.checked })} /> Slack security alerts (Scale)</label>
                      <label><input type="checkbox" disabled={!isAdmin} checked={notifPrefs.critical_alerts} onChange={(e) => setNotifPrefs({ ...notifPrefs, critical_alerts: e.target.checked })} /> Critical findings</label>
                      <label><input type="checkbox" disabled={!isAdmin} checked={notifPrefs.high_alerts} onChange={(e) => setNotifPrefs({ ...notifPrefs, high_alerts: e.target.checked })} /> High-severity findings</label>
                      <label><input type="checkbox" disabled={!isAdmin} checked={notifPrefs.scan_failed_alerts} onChange={(e) => setNotifPrefs({ ...notifPrefs, scan_failed_alerts: e.target.checked })} /> Scan &amp; AWS connection failures</label>
                      {isAdmin && <button type="submit" className="sq-btn-primary" disabled={busy} style={{ width: 'fit-content' }}>Save Notification Preferences</button>}
                    </form>
                  </section>
                )}

                {section === 'integrations' && (
                  <section className="sq-card">
                    <h2>Integrations</h2>
                    <div className="sq-stats-grid" style={{ marginTop: '12px' }}>
                      {(overview?.integrations || []).map((intg) => (
                        <div key={intg.id} className="sq-card">
                          <div className="sq-page-head-row">
                            <strong>{intg.name}</strong>
                            <span className="sq-plan-badge">{intg.connected ? 'CONNECTED' : intg.requiresPlan === 'scale' && !isScale ? 'SCALE PLAN' : 'NOT CONFIGURED'}</span>
                          </div>
                          <p className="sq-muted" style={{ fontSize: '0.85rem', marginTop: '6px' }}>{intg.description}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {section === 'monitoring' && (
                  <section className="sq-card">
                    <h2>Security Monitoring Preferences</h2>
                    <p className="sq-muted">
                      {isScale ? 'Configure default AWS regions, severity threshold, and suppressed rule IDs for automated monitoring.' : 'Seed plan uses manual scanning only. Upgrade to Scale for automated threat monitoring.'}
                    </p>
                    <form onSubmit={(e) => void handleSaveMonitoringPrefs(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px', maxWidth: '480px' }}>
                      <div>
                        <label className="sq-label">Default AWS Regions (comma-separated)</label>
                        <input className="sq-input sq-mono" disabled={!isAdmin} value={regionsInput} onChange={(e) => setRegionsInput(e.target.value)} />
                      </div>
                      <div>
                        <label className="sq-label">Minimum Severity</label>
                        <select className="sq-input" disabled={!isAdmin} value={minSeverity} onChange={(e) => setMinSeverity(e.target.value as 'critical' | 'high' | 'medium' | 'low')}>
                          <option value="critical">Critical</option>
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </div>
                      <div>
                        <label className="sq-label">Suppressed Rule IDs (comma-separated)</label>
                        <input className="sq-input sq-mono" disabled={!isAdmin} value={suppressedInput} onChange={(e) => setSuppressedInput(e.target.value)} placeholder="e.g. S3-02" />
                      </div>
                      {isAdmin && <button type="submit" className="sq-btn-primary" disabled={busy}>Save Monitoring Preferences</button>}
                    </form>
                  </section>
                )}

                {section === 'audit' && (
                  <section className="sq-card">
                    <div className="sq-page-head-row">
                      <h2>Workspace Audit Logs</h2>
                      <input className="sq-input" style={{ maxWidth: '220px' }} placeholder="Filter by action or resource…" value={auditFilter} onChange={(e) => setAuditFilter(e.target.value)} />
                    </div>
                    {filteredLogs.length === 0 ? (
                      <p className="sq-muted" style={{ marginTop: '10px' }}>No audit events match the filter.</p>
                    ) : (
                      <div className="sq-table-wrap" style={{ marginTop: '10px' }}>
                        <table className="sq-table">
                          <thead><tr><th>Action</th><th>Resource</th><th>Timestamp</th></tr></thead>
                          <tbody>
                            {filteredLogs.map((l) => (
                              <tr key={l.id}>
                                <td className="sq-mono">{l.action}</td>
                                <td>{l.resource_type}</td>
                                <td className="sq-muted">{new Date(l.created_at).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

                {section === 'retention' && (
                  <section className="sq-card">
                    <h2>Data &amp; Retention</h2>
                    <p className="sq-muted">
                      Current plan ({overview?.retention.planTier.toUpperCase()}) retains scan evidence and security history for <strong>{overview?.retention.evidenceHistoryDays} days</strong>.
                    </p>
                    {isAdmin && (
                      <button type="button" className="sq-btn-ghost" style={{ marginTop: '12px' }} onClick={() => void handleExportWorkspace()}>
                        <Download size={14} /> Export Workspace Data (JSON)
                      </button>
                    )}
                  </section>
                )}

                {section === 'danger' && (
                  <section className="sq-card" style={{ borderColor: 'rgba(239, 68, 68, 0.35)' }}>
                    <h2 style={{ color: '#fca5a5' }}><Trash2 size={18} /> Danger Zone (Owner Only)</h2>
                    {!isOwner ? (
                      <p className="sq-muted">Only the workspace Owner can transfer ownership or permanently delete this workspace.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '12px', maxWidth: '460px' }}>
                        <form onSubmit={(e) => void handleTransferOwnership(e)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label className="sq-label">Transfer Workspace Ownership</label>
                          <select className="sq-input" value={transferTarget} onChange={(e) => setTransferTarget(e.target.value)} required>
                            <option value="">Select eligible member…</option>
                            {members.filter((m) => !m.isCurrentUser).map((m) => (
                              <option key={m.userId} value={m.userId}>{m.fullName || m.email} ({m.role})</option>
                            ))}
                          </select>
                          <button type="submit" className="sq-btn-ghost" disabled={busy}>Transfer Ownership</button>
                        </form>

                        <form onSubmit={(e) => void handleDeleteWorkspace(e)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label className="sq-label">Delete Workspace — type <code className="sq-mono">{overview?.general.name}</code> to confirm</label>
                          <input className="sq-input" value={confirmWorkspaceName} onChange={(e) => setConfirmWorkspaceName(e.target.value)} placeholder={overview?.general.name} required />
                          <button type="submit" className="sq-btn-primary" disabled={busy} style={{ background: '#dc2626' }}>
                            Permanently Delete Workspace
                          </button>
                        </form>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
