import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const PLANS = [
  {
    id: 'seed',
    name: 'Seed — Manual Security Assessments',
    price: '$149 / month',
    trial: '7-day free trial included',
    features: [
      'Up to 3 AWS accounts',
      'Manual on-demand security scans',
      '0–100 Securiq Security Score & posture overview',
      'All findings, severity details & assessment history',
      'Supported remediation guidance & cloud asset visibility',
      'No automated threat detection, Slack/email alerts, API, or webhooks',
    ],
  },
  {
    id: 'scale',
    name: 'Scale — Automated Cloud Security Monitoring',
    price: '$399 / month',
    trial: '7-day free trial included',
    features: [
      'Everything in Seed',
      'Up to 5 AWS accounts',
      'Scheduled automated threat detection & reconciliation',
      'Automatic security event generation & history',
      'Slack, Email & In-app security notifications',
      'API key management & Securiq REST API (/api/v1)',
      'Signed outgoing webhook event delivery',
    ],
  },
];

export default function BillingPage() {
  const { activeOrg } = useAuth();
  const currentTier = activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed';
  const trialEndsAt = activeOrg?.trial_ends_at ? new Date(activeOrg.trial_ends_at) : null;
  const daysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((trialEndsAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : null;

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Billing &amp; Plan</h1>
          <p className="sq-muted">
            Current plan: <strong>{currentTier.toUpperCase()}</strong>
            {activeOrg?.subscription_status === 'trialing' && daysLeft !== null
              ? ` · 7-day trial (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining)`
              : activeOrg?.subscription_status === 'expired'
                ? ' · Trial expired'
                : ''}
          </p>
        </div>

        <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentTier;
            return (
              <section key={plan.id} className="sq-card">
                <div className="sq-page-head-row">
                  <h2>{plan.name}</h2>
                  {isCurrent && <span className="sq-plan-badge">CURRENT</span>}
                </div>
                <div className="sq-metric" style={{ fontSize: '1.5rem', margin: '0.5rem 0 0.15rem' }}>
                  {plan.price}
                </div>
                <div className="sq-muted" style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                  {plan.trial}
                </div>
                <ul className="sq-muted" style={{ paddingLeft: '1.1rem', lineHeight: 1.7 }}>
                  {plan.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
