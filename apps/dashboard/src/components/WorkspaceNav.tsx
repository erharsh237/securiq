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
