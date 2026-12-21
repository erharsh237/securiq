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
    <aside className="sq-sidebar" aria-label="Securiq workspace navigation">
      <div className="sq-sidebar-top">
        <div className="sq-sidebar-brand">
          <div className="sq-brand">
            <img
              src="/logo.png"
              alt="SECURIQ"
              height={28}
              style={{ display: 'block', filter: 'invert(1) hue-rotate(180deg) brightness(1.08)' }}
            />
          </div>
          <span className="sq-plan-badge">
            {planTier.toUpperCase()}{isTrial ? ' TRIAL' : ''}
          </span>
        </div>

        <div>
          <div className="sq-sidebar-group-label">Core</div>
          <nav className="sq-sidebar-nav">
            {coreItems.map((item) => {
              const Icon = item.icon;
              if (item.tierBadge) {
                return (
                  <button
                    type="button"
                    key={item.to}
                    className="sq-sidebar-link sq-sidebar-link-btn"
                    onClick={() =>
                      setLockedFeature({ label: item.label, tierBadge: item.tierBadge! })
                    }
                  >
                    <span className="sq-sidebar-link-main">
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </span>
                    <span className="sq-tier-tag">
                      <Lock size={10} />
                      {item.tierBadge}
                    </span>
                  </button>
                );
              }
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sq-sidebar-link ${pathname === item.to ? 'active' : ''}`}
                >
                  <span className="sq-sidebar-link-main">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="sq-sidebar-group-label">Advanced Features</div>
          <nav className="sq-sidebar-nav">
            {advancedItems.map((item) => {
              const Icon = item.icon;
              if (item.tierBadge) {
                return (
                  <button
                    type="button"
                    key={item.to}
                    className="sq-sidebar-link sq-sidebar-link-btn"
                    onClick={() =>
                      setLockedFeature({ label: item.label, tierBadge: item.tierBadge! })
                    }
                  >
                    <span className="sq-sidebar-link-main">
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </span>
                    <span className="sq-tier-tag">
                      <Lock size={10} />
                      {item.tierBadge}
                    </span>
                  </button>
                );
              }
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sq-sidebar-link ${pathname === item.to ? 'active' : ''}`}
                >
                  <span className="sq-sidebar-link-main">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="sq-sidebar-footer">
        {user && (
          <button
            type="button"
            className="sq-sidebar-link sq-sidebar-link-btn"
            onClick={() => {
              setFbStatus(null);
              setFeedbackOpen(true);
            }}
            style={{ width: '100%', marginBottom: '4px' }}
          >
            <span className="sq-sidebar-link-main">
              <MessageSquare size={15} />
              <span>Send Feedback</span>
            </span>
          </button>
        )}
        <div className="sq-muted" style={{ fontSize: '0.78rem', padding: '0 4px' }}>
          {user ? activeOrg?.name || 'Securiq Workspace' : 'Sign in to start your 7-day trial'}
        </div>
        {user ? (
          <button type="button" className="sq-btn-ghost" onClick={signOut} style={{ width: '100%' }}>
            Sign Out
          </button>
        ) : (
          <Link to="/login" className="sq-btn-primary" style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}>
            Sign In / Start Trial
          </Link>
        )}
      </div>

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
            <p className="sq-muted" style={{ margin: '0 0 1rem', fontSize: '0.82rem' }}>
              Report a bug or suggest an improvement. It goes straight to the Securiq team.
            </p>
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
    </aside>
  );
}
