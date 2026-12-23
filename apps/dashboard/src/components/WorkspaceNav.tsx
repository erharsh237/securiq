import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CreditCard,
  FileText,
  HelpCircle,
  History,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Lock,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldAlert,
  User as UserIcon,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LockedFeatureState {
  label: string;
  tierBadge: string;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  scaleOnly?: boolean;
}

export default function WorkspaceNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, activeOrg, organizations, selectOrg, signOut } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [lockedFeature, setLockedFeature] = useState<LockedFeatureState | null>(null);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbCategory, setFbCategory] = useState('bug');
  const [fbSubject, setFbSubject] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSending, setFbSending] = useState(false);
  const [fbStatus, setFbStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const planTier = activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed';
  const isScale = planTier === 'scale';
  const isTrial =
    activeOrg?.subscription_status === 'trialing' ||
    activeOrg?.trial_status === 'active' ||
    activeOrg?.trial_status === 'expiring_soon';

  const marketingBase = (
    import.meta.env.VITE_MARKETING_URL ||
    (import.meta.env.DEV ? 'http://localhost:6001' : 'https://securiq.co')
  ).replace(/\/$/, '');

  const prefix = user?.id ? `/u/${user.id}` : '';
  const route = (path: string) => `${prefix}${path}`;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!lockedFeature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLockedFeature(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lockedFeature]);

  const navGroups: Array<{ label: string; items: NavItem[] }> = [
    {
      label: 'Overview',
      items: [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }],
    },
    {
      label: 'Security',
      items: [
        { to: '/dashboard/findings', label: 'Security Findings', icon: ShieldAlert },
        { to: '/dashboard/accounts', label: 'AWS Accounts', icon: Cloud },
        { to: '/dashboard/recommendations', label: 'Recommendations', icon: Lightbulb },
        { to: '/dashboard/assessments', label: 'Assessments', icon: History },
        { to: '/reports', label: 'Reports & Evidence', icon: FileText },
      ],
    },
    {
      label: 'Scale Capabilities',
      items: [
        { to: '/dashboard/events', label: 'Security Events', icon: Activity, scaleOnly: true },
        { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, scaleOnly: true },
      ],
    },
    {
      label: 'Integrations',
      items: [
        { to: '/dashboard/monitoring', label: 'Monitoring Settings', icon: Activity, scaleOnly: true },
        { to: '/dashboard/webhooks', label: 'Webhooks', icon: Webhook, scaleOnly: true },
        { to: '/dashboard/api-keys', label: 'API Keys', icon: KeyRound, scaleOnly: true },
      ],
    },
    {
      label: 'Workspace',
      items: [
        { to: '/dashboard/team', label: 'Team', icon: Users },
        { to: '/dashboard/billing', label: 'Plan & Billing', icon: CreditCard },
        { to: '/dashboard/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const filteredQuick = searchQuery.trim()
    ? allItems.filter((item) => item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : [];

  const isRouteActive = (target: string) => {
    const clean = pathname.replace(/^\/u\/[^/]+/, '');
    if (target === '/dashboard') {
      return clean === '/dashboard' || clean === '/';
    }
    return clean === target || clean.startsWith(`${target}/`);
  };

  return (
    <>
      {/* Top Navigation Header */}
      <header className="sq-app-header" aria-label="Securiq dashboard header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative' }}>
          <button
            type="button"
            className="sq-header-icon-btn"
            aria-label="Toggle navigation drawer"
            onClick={() => setMobileOpen((v) => !v)}
            style={{ width: '34px', padding: 0 }}
          >
            <Menu size={15} />
          </button>

          <Link
            to={route('/dashboard')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
          >
            <span style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '0.07em', color: '#e6f1ff' }}>
              SECURIQ.
            </span>
          </Link>

          {/* Workspace Switcher */}
          {activeOrg && (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="sq-header-icon-btn"
                onClick={() => setOrgMenuOpen((v) => !v)}
                aria-label="Switch organization workspace"
              >
                <Building2 size={13} />
                <span>{activeOrg.name}</span>
                <span className="sq-plan-badge" style={{ marginLeft: '4px' }}>
                  {planTier.toUpperCase()}
                  {isTrial ? ' TRIAL' : ''}
                </span>
              </button>
              {orgMenuOpen && organizations.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '42px',
                    zIndex: 60,
                    minWidth: '220px',
                    background: '#0d1526',
                    border: '1px solid rgba(136,146,176,0.22)',
                    borderRadius: '12px',
                    padding: '6px',
                    boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
                  }}
                >
                  <div style={{ padding: '4px 8px 6px', fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                    Authorized Workspaces
                  </div>
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      className={`sq-app-nav-item ${org.id === activeOrg.id ? 'active' : ''}`}
                      onClick={() => {
                        selectOrg(org.id);
                        setOrgMenuOpen(false);
                      }}
                    >
                      <span>{org.name}</span>
                      <span className="sq-plan-badge">{org.plan_tier.toUpperCase()}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Search / Quick Jump */}
        <div className="sq-header-search">
          <Search
            size={14}
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }}
          />
          <input
            type="search"
            className="sq-header-search-input"
            placeholder="Jump to findings, AWS accounts, billing…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search dashboard navigation"
          />
          {filteredQuick.length > 0 && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '40px',
                zIndex: 60,
                background: '#0d1526',
                border: '1px solid rgba(136,146,176,0.24)',
                borderRadius: '12px',
                padding: '6px',
                boxShadow: '0 14px 36px rgba(0,0,0,0.65)',
              }}
            >
              {filteredQuick.slice(0, 6).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    className="sq-app-nav-item"
                    onClick={() => {
                      setSearchQuery('');
                      if (item.scaleOnly && !isScale) {
                        setLockedFeature({ label: item.label, tierBadge: 'Scale' });
                      } else {
                        navigate(route(item.to));
                      }
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Icon size={14} />
                      <span>{item.label}</span>
                    </span>
                    {item.scaleOnly && !isScale && <Lock size={12} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Header Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
          <button
            type="button"
            className="sq-header-icon-btn"
            title="Notifications"
            aria-label="Notifications"
            onClick={() => {
              if (!isScale) {
                setLockedFeature({ label: 'Notifications', tierBadge: 'Scale' });
              } else {
                navigate(route('/dashboard/notifications'));
              }
            }}
            style={{ width: '34px', padding: 0 }}
          >
            <Bell size={14} />
          </button>

          {user && (
            <button
              type="button"
              className="sq-header-icon-btn"
              title="Help & Feedback"
              onClick={() => {
                setFbStatus(null);
                setFeedbackOpen(true);
              }}
            >
              <HelpCircle size={14} />
              <span>Feedback</span>
            </button>
          )}

          <button
            type="button"
            className="sq-header-icon-btn"
            title="Account menu"
            aria-label="Account menu"
            onClick={() => setProfileOpen((v) => !v)}
            style={{ width: '34px', padding: 0 }}
          >
            <UserIcon size={14} />
          </button>

          {profileOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '44px',
                zIndex: 60,
                width: '240px',
                background: '#0d1526',
                border: '1px solid rgba(136,146,176,0.22)',
                borderRadius: '14px',
                padding: '10px',
                boxShadow: '0 16px 40px rgba(0,0,0,0.65)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ padding: '6px 8px 8px', borderBottom: '1px solid rgba(136,146,176,0.14)', marginBottom: '4px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#e6f1ff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.email || 'Account'}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#8892b0', marginTop: '2px', fontFamily: 'ui-monospace, monospace' }}>
                  {user?.id ? `ID: ${user.id.slice(0, 8)}…` : activeOrg?.name || 'Workspace'}
                </div>
              </div>
              <Link to={route('/dashboard/team')} className="sq-app-nav-item" onClick={() => setProfileOpen(false)}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><Users size={13} /> Workspace &amp; Team</span>
              </Link>
              <Link to={route('/dashboard/billing')} className="sq-app-nav-item" onClick={() => setProfileOpen(false)}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><CreditCard size={13} /> Plan &amp; Billing</span>
              </Link>
              <Link to={route('/dashboard/settings')} className="sq-app-nav-item" onClick={() => setProfileOpen(false)}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><Settings size={13} /> Settings</span>
              </Link>
              {user ? (
                <button
                  type="button"
                  className="sq-app-nav-item"
                  style={{ color: '#fca5a5' }}
                  onClick={() => {
                    setProfileOpen(false);
                    signOut();
                  }}
                >
                  <span>Log out</span>
                </button>
              ) : (
                <Link to="/login" className="sq-app-nav-item" onClick={() => setProfileOpen(false)}>
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Collapsible Left Vertical Sidebar */}
      <aside
        className={`sq-app-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Securiq primary sidebar"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', padding: '0 4px' }}>
            {!collapsed && (
              <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', color: '#64748b', textTransform: 'uppercase' }}>
                {planTier.toUpperCase()} CONSOLE
              </span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="sq-header-icon-btn"
              style={{ width: '28px', height: '28px', padding: 0 }}
            >
              {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
            </button>
          </div>

          {navGroups.map((group) => (
            <div key={group.label} className="sq-app-sidebar-group">
              {!collapsed && <div className="sq-app-sidebar-label">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon;
                const locked = Boolean(item.scaleOnly && !isScale);
                if (locked) {
                  return (
                    <button
                      key={item.to}
                      type="button"
                      title={item.label}
                      className="sq-app-nav-item"
                      onClick={() => setLockedFeature({ label: item.label, tierBadge: 'Scale' })}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                        <Icon size={15} />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed && (
                        <span className="sq-tier-tag">
                          <Lock size={10} /> Scale
                        </span>
                      )}
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.to}
                    to={route(item.to)}
                    title={item.label}
                    className={`sq-app-nav-item ${isRouteActive(item.to) ? 'active' : ''}`}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                      <Icon size={15} />
                      {!collapsed && <span>{item.label}</span>}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {!collapsed && (
          <div style={{ borderTop: '1px solid rgba(136,146,176,0.14)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {!isScale && (
              <Link
                to={route('/dashboard/billing')}
                className="sq-btn-primary"
                style={{ width: '100%', padding: '8px 12px', fontSize: '0.78rem', borderRadius: '10px' }}
              >
                Upgrade to Scale
              </Link>
            )}
            <div style={{ fontSize: '0.72rem', color: '#64748b', padding: '0 4px' }}>
              {activeOrg?.name || 'Securiq'} · {planTier.toUpperCase()}
            </div>
          </div>
        )}
      </aside>

      {/* Feedback Modal (Auto-captures Account ID & Registered Email) */}
      {feedbackOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sq-feedback-title"
          onClick={() => setFeedbackOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            background: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(4px)',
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
              maxWidth: '430px',
              background: '#0d1526',
              border: '1px solid rgba(136, 146, 176, 0.24)',
              borderRadius: '14px',
              padding: '1.35rem',
              color: '#e6f1ff',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <h3 id="sq-feedback-title" style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                <MessageSquare size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                Send Feedback
              </h3>
              <button
                type="button"
                aria-label="Close feedback dialog"
                onClick={() => setFeedbackOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#8892b0', cursor: 'pointer', padding: '2px' }}
              >
                <X size={16} />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                background: 'rgba(17, 34, 64, 0.65)',
                border: '1px solid rgba(136, 146, 176, 0.16)',
                marginBottom: '0.85rem',
                fontSize: '0.75rem',
                color: '#8892b0',
              }}
            >
              <div>
                <span>Account ID: </span>
                <code className="sq-mono" style={{ color: '#e6f1ff' }}>{user?.id || '—'}</code>
              </div>
              <div>
                <span>Email: </span>
                <span style={{ color: '#e6f1ff' }}>{user?.email || '—'}</span>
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
                  const feedbackEndpoint =
                    import.meta.env.VITE_FEEDBACK_API_URL ||
                    'https://testing-98349829348.securiq.co/api/feedback';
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
                  setFbStatus({ type: 'ok', text: 'Feedback sent to Securiq Support.' });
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

      {/* Scale Upgrade Modal */}
      {lockedFeature && (
        <div
          className="sq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sq-upgrade-modal-title"
          onClick={() => setLockedFeature(null)}
        >
          <div className="sq-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sq-modal-head">
              <span className="sq-plan-badge">{lockedFeature.tierBadge.toUpperCase()} PLAN</span>
              <button
                type="button"
                className="sq-icon-btn"
                aria-label="Close upgrade dialog"
                onClick={() => setLockedFeature(null)}
              >
                <X size={16} />
              </button>
            </div>
            <h2 id="sq-upgrade-modal-title" className="sq-modal-title">
              Unlock {lockedFeature.label}
            </h2>
            <p className="sq-muted">
              Upgrade to <strong>Scale (₹32,999/mo)</strong> for automated monitoring, security event history, Slack/email notifications, REST API keys, and outgoing webhooks.
            </p>
            <div className="sq-modal-actions">
              <Link
                to={route('/dashboard/billing')}
                className="sq-btn-primary"
                style={{ flex: 1 }}
                onClick={() => setLockedFeature(null)}
              >
                Upgrade to Scale
              </Link>
              <a
                href={`${marketingBase}/#pricing`}
                target="_blank"
                rel="noopener noreferrer"
                className="sq-btn-ghost"
              >
                Compare Plans
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
