import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0 / month',
    features: ['1 AWS account', '1 manual scan / 30 days', '0–100 Securiq Score', 'Top 3 findings unlocked'],
  },
  {
    id: 'seed',
    name: 'Seed',
    price: '$149 / month',
    features: [
      'Up to 3 AWS accounts',
      'Daily scheduled scans',
      'All Seed Top 10 findings + Fix Drawer',
      'Terraform HCL, AWS CLI & Verify Fix',
      'SOC 2 & CIS v7.1.0 mapping + Slack + 2-page PDF',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    price: '$399 / month',
    features: [
      'Unlimited AWS accounts',
      'All Seed features',
      'Hosted Trust Center + Trust Link',
      'GitHub Terraform PR automation',
      '12-month audit evidence export',
    ],
  },
];

export default function BillingPage() {
  const { activeOrg } = useAuth();
  const currentTier = activeOrg?.plan_tier || 'free';

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Billing &amp; Plan</h1>
          <p className="sq-muted">
            Current subscription tier: <strong>{currentTier.toUpperCase()}</strong>
          </p>
        </div>

        <div className="sq-stats-grid">
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentTier;
            return (
              <section key={plan.id} className="sq-card">
                <div className="sq-page-head-row">
                  <h2>{plan.name}</h2>
                  {isCurrent && <span className="sq-plan-badge">CURRENT</span>}
                </div>
                <div className="sq-metric" style={{ fontSize: '1.5rem', margin: '0.5rem 0' }}>{plan.price}</div>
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
