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
  ShieldCheck,
  Lock,
  Activity,
  Server,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function WorkspaceNav() {
  const { pathname } = useLocation();
  const { activeOrg, signOut } = useAuth();
  const planTier = activeOrg?.plan_tier || 'free';
  const isSeedPlus = planTier === 'seed' || planTier === 'scale';
  const isScale = planTier === 'scale';

  const coreItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/website-audit', label: 'Website Audit', icon: Globe },
    { to: '/accounts', label: 'AWS Accounts', icon: Cloud },
    { to: '/assets', label: 'Assets', icon: Server },
    { to: '/findings', label: 'Security Findings', icon: ShieldAlert },
    { to: '/scans', label: 'Scans & History', icon: History },
    { to: '/monitoring', label: 'Monitoring', icon: Activity },
    { to: '/reports', label: 'Reports & Evidence', icon: FileText, tierBadge: !isSeedPlus ? 'Seed+' : undefined },
  ];

  const advancedItems = [
    { to: '/integrations/slack', label: 'Integrations', icon: MessageSquare, tierBadge: !isSeedPlus ? 'Seed+' : undefined },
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
            <ShieldCheck size={20} />
            <span>SECURIQ</span>
          </div>
          <span className="sq-plan-badge">{planTier.toUpperCase()}</span>
        </div>

        <div>
          <div className="sq-sidebar-group-label">Core</div>
          <nav className="sq-sidebar-nav">
            {coreItems.map((item) => {
              const Icon = item.icon;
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
                  {item.tierBadge && (
                    <span className="sq-tier-tag">
                      <Lock size={10} />
                      {item.tierBadge}
                    </span>
                  )}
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
                  {item.tierBadge && (
                    <span className="sq-tier-tag">
                      <Lock size={10} />
                      {item.tierBadge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="sq-sidebar-footer">
        <div className="sq-muted" style={{ fontSize: '0.78rem', padding: '0 4px' }}>
          {activeOrg?.name || 'Securiq Workspace'}
        </div>
        <button type="button" className="sq-btn-ghost" onClick={signOut} style={{ width: '100%' }}>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
