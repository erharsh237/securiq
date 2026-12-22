import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Cloud,
  ShieldAlert,
  History,
  FileText,
  MessageSquare,
  GitPullRequest,
  Globe,
  Settings,
  CreditCard,
  Lock,
  Activity,
  Server,
  KeyRound,
  Bell,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LockedFeatureState {
  label: string;
  tierBadge: string;
}

export default function WorkspaceNav() {
  const { pathname } = useLocation();
  const { user, activeOrg, signOut } = useAuth();
  const [lockedFeature, setLockedFeature] = useState<LockedFeatureState | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbCategory, setFbCategory] = useState('bug');
  const [fbSubject, setFbSubject] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSending, setFbSending] = useState(false);
  const [fbStatus, setFbStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const planTier = activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed';
  const isScale = planTier === 'scale';
  const isTrial = activeOrg?.subscription_status === 'trialing' || activeOrg?.trial_status === 'active' || activeOrg?.trial_status === 'expiring_soon';

  const marketingBase = (
    import.meta.env.VITE_MARKETING_URL ||
    (import.meta.env.DEV ? 'http://localhost:6001' : 'https://securiq.co')
  ).replace(/\/$/, '');

  useEffect(() => {
    if (!lockedFeature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLockedFeature(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lockedFeature]);

  const coreItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/scan', label: 'Security Scan', icon: Globe },
    { to: '/accounts', label: 'AWS Accounts', icon: Cloud },
    { to: '/assets', label: 'Assets', icon: Server },
    { to: '/findings', label: 'Security Findings', icon: ShieldAlert },
    { to: '/scans', label: 'Scans & History', icon: History },
    { to: '/monitoring', label: 'Monitoring', icon: Activity, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/reports', label: 'Reports & Evidence', icon: FileText },
  ];

  const advancedItems = [
    { to: '/notifications', label: 'Notifications', icon: Bell, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/integrations/api', label: 'API & Webhooks', icon: KeyRound, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/integrations/slack', label: 'Slack Alerts', icon: MessageSquare, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/integrations/github', label: 'GitHub Automation', icon: GitPullRequest, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/trust-center', label: 'Trust Center', icon: Globe, tierBadge: !isScale ? 'Scale' : undefined },
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '/billing', label: 'Billing & Plan', icon: CreditCard },
  ];

  return (
    <>
    <header className="sq-pebble-nav" aria-label="Securiq workspace navigation">
      <div className="sq-pebble-row">
        <div className="sq-pebble-left">
          <Link to="/dashboard" className="sq-brand" style={{ textDecoration: 'none' }}>
            <span style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '0.06em', color: '#fafafa' }}>
              SECURIQ.
            </span>
          </Link>
          <span className="sq-plan-badge">
            {planTier.toUpperCase()}{isTrial ? ' TRIAL' : ''}
          </span>
        </div>

        <nav className="sq-pebble-pill-bar" aria-label="Primary workspace sections">
          {[
            { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
            { to: '/accounts', label: 'AWS', icon: Cloud },
            { to: '/findings', label: 'Findings', icon: ShieldAlert },
            { to: '/scans', label: 'Scans', icon: History },
            { to: '/reports', label: 'Reports', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`sq-pebble-pill ${pathname === item.to || pathname.endsWith(item.to) ? 'active' : ''}`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sq-pebble-right" style={{ position: 'relative' }}>
          <Link to="/findings" className="sq-pebble-icon-btn" title="Search findings" aria-label="Search" style={{ width: '34px', padding: 0 }}>
            <Search size={14} />
          </Link>
          <Link to="/settings" className="sq-pebble-icon-btn" title="Settings" aria-label="Settings" style={{ width: '34px', padding: 0 }}>
            <Settings size={14} />
          </Link>
          <button
            type="button"
            className="sq-pebble-icon-btn"
            title="Profile & account"
            aria-label="Profile"
            style={{ width: '34px', padding: 0 }}
            onClick={() => setProfileOpen((v) => !v)}
          >
            <UserIcon size={14} />
          </button>
          {profileOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '42px',
                zIndex: 50,
                width: '230px',
                background: '#0d0d10',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '14px',
                padding: '10px',
                boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ padding: '6px 8px 8px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '4px' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fafafa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.email || 'Account'}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#71717a', marginTop: '2px', fontFamily: 'ui-monospace, monospace' }}>
                  {user?.id ? `ID: ${user.id.slice(0, 8)}…` : activeOrg?.name || 'Workspace'}
                </div>
              </div>
              <Link to="/billing" className="sq-pebble-sublink" style={{ padding: '6px 8px', border: 'none' }} onClick={() => setProfileOpen(false)}>
                <CreditCard size={13} /> <span>Billing &amp; Plan</span>
              </Link>
              {user && (
                <button
                  type="button"
                  className="sq-pebble-sublink"
                  style={{ padding: '6px 8px', border: 'none', textAlign: 'left', width: '100%' }}
                  onClick={() => {
                    setProfileOpen(false);
                    setFbStatus(null);
                    setFeedbackOpen(true);
                  }}
                >
                  <MessageSquare size={13} /> <span>Send Feedback</span>
                </button>
              )}
              {user ? (
                <button
                  type="button"
                  className="sq-pebble-sublink"
                  style={{ padding: '6px 8px', border: 'none', textAlign: 'left', width: '100%', color: '#fca5a5' }}
                  onClick={() => {
                    setProfileOpen(false);
                    signOut();
                  }}
                >
                  <span>Sign out</span>
                </button>
              ) : (
                <Link to="/login" className="sq-pebble-sublink" style={{ padding: '6px 8px', border: 'none' }} onClick={() => setProfileOpen(false)}>
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="sq-pebble-subbar" aria-label="Secondary workspace tools">
        {[
          { to: '/scan', label: 'Website Scan', icon: Globe },
          { to: '/assets', label: 'Assets', icon: Server },
          { to: '/monitoring', label: 'Monitoring', icon: Activity, tierBadge: !isScale ? 'Scale' : undefined },
          { to: '/notifications', label: 'Notifications', icon: Bell, tierBadge: !isScale ? 'Scale' : undefined },
          { to: '/integrations/api', label: 'API & Webhooks', icon: KeyRound, tierBadge: !isScale ? 'Scale' : undefined },
          { to: '/integrations/slack', label: 'Slack', icon: MessageSquare, tierBadge: !isScale ? 'Scale' : undefined },
          { to: '/integrations/github', label: 'GitHub', icon: GitPullRequest, tierBadge: !isScale ? 'Scale' : undefined },
          { to: '/trust-center', label: 'Trust Center', icon: Globe, tierBadge: !isScale ? 'Scale' : undefined },
        ].map((item) => {
          const Icon = item.icon;
          if (item.tierBadge) {
            return (
              <button
                type="button"
                key={item.to}
                className="sq-pebble-sublink"
                onClick={() =>
                  setLockedFeature({ label: item.label, tierBadge: item.tierBadge! })
                }
              >
                <Icon size={12} />
                <span>{item.label}</span>
                <Lock size={10} style={{ opacity: 0.6 }} />
              </button>
            );
          }
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`sq-pebble-sublink ${pathname === item.to || pathname.endsWith(item.to) ? 'active' : ''}`}
            >
              <Icon size={12} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>

      {feedbackOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sq-feedback-title"
          onClick={() => setFeedbackOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              background: '#111114',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '12px',
              padding: '1.25rem',
              color: '#fafafa',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <h3 id="sq-feedback-title" style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                Send Feedback
              </h3>
              <button
                type="button"
                aria-label="Close feedback dialog"
                onClick={() => setFeedbackOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#a1a1aa', cursor: 'pointer', padding: '2px' }}
              >
                <X size={16} />
              </button>
            </div>
            <p className="sq-muted" style={{ margin: '0 0 0.75rem', fontSize: '0.82rem' }}>
              Report a bug or suggest an improvement. It goes straight to the Securiq team.
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                marginBottom: '0.85rem',
                fontSize: '0.75rem',
                color: '#a1a1aa',
              }}
            >
              <div>
                <span style={{ color: '#71717a' }}>Account ID: </span>
                <code className="sq-mono" style={{ color: '#e4e4e7' }}>{user?.id || '—'}</code>
              </div>
              <div>
                <span style={{ color: '#71717a' }}>Email: </span>
                <span style={{ color: '#e4e4e7' }}>{user?.email || '—'}</span>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (fbMessage.trim().length < 5) {
                  setFbStatus({ type: 'err', text: 'Please enter at least 5 characters.' });
                  return;
                }
                setFbSending(true);
                setFbStatus(null);
                try {
                  const feedbackEndpoint = (
                    import.meta.env.VITE_FEEDBACK_API_URL ||
                    'https://testing-98349829348.securiq.co/api/feedback'
                  );
                  const resp = await fetch(feedbackEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      category: fbCategory,
                      subject: fbSubject.trim(),
                      message: fbMessage.trim(),
                      userEmail: user?.email || '',
                      userId: user?.id || null,
                      workspaceName: activeOrg?.name || '',
                    }),
                  });
                  const data = await resp.json().catch(() => ({}));
                  if (!resp.ok) {
                    setFbStatus({ type: 'err', text: data.error || 'Could not send feedback.' });
                    return;
                  }
                  setFbSubject('');
                  setFbMessage('');
                  setFbStatus({ type: 'ok', text: 'Feedback sent! Thank you.' });
                } catch {
                  setFbStatus({ type: 'err', text: 'Network error sending feedback.' });
                } finally {
                  setFbSending(false);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
            >
              <div>
                <label className="sq-label">Type</label>
                <select className="sq-input" value={fbCategory} onChange={(e) => setFbCategory(e.target.value)}>
                  <option value="bug">Bug Report</option>
                  <option value="feature">Feature Request</option>
                  <option value="ux">Design / UX</option>
                  <option value="question">Question</option>
                </select>
              </div>
              <div>
                <label className="sq-label">Subject (optional)</label>
                <input
                  type="text"
                  className="sq-input"
                  placeholder="Short summary"
                  value={fbSubject}
                  onChange={(e) => setFbSubject(e.target.value)}
                />
              </div>
              <div>
                <label className="sq-label">Message</label>
                <textarea
                  className="sq-input"
                  rows={4}
                  placeholder="What happened or what would make Securiq better?"
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  required
                  style={{ resize: 'vertical' }}
                />
              </div>
              {fbStatus && (
                <div style={{ fontSize: '0.8rem', color: fbStatus.type === 'ok' ? '#6ee7b7' : '#fca5a5' }}>
                  {fbStatus.text}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="sq-btn-ghost" onClick={() => setFeedbackOpen(false)}>
                  Close
                </button>
                <button type="submit" className="sq-btn-primary" disabled={fbSending}>
                  {fbSending ? 'Sending…' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lockedFeature && (
        <div
          className="sq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sq-upgrade-modal-title"
          onClick={() => setLockedFeature(null)}
        >
          <div className="sq-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sq-modal-header">
              <span className="sq-plan-badge">
                <Lock size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
                {lockedFeature.tierBadge}
              </span>
              <button
                type="button"
                className="sq-icon-btn"
                onClick={() => setLockedFeature(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <h2 id="sq-upgrade-modal-title" className="sq-modal-title">
              {lockedFeature.label} is locked
            </h2>
            <p className="sq-muted">
              This feature is available after upgrading to the{' '}
              <strong>
                {lockedFeature.tierBadge === 'Scale' ? 'Scale' : 'Seed or Scale'}
              </strong>{' '}
              plan.
            </p>
            <div className="sq-modal-actions">
              <a
                href={`${marketingBase}/#pricing`}
                className="sq-btn-primary"
                style={{ flex: 1 }}
              >
                View Pricing &amp; Upgrade
              </a>
              <button
                type="button"
                className="sq-btn-ghost"
                onClick={() => setLockedFeature(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
