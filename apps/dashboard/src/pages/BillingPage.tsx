import { useState } from 'react';
import WorkspaceNav from '../components/WorkspaceNav';
import { ApiError, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const PLANS = [
  {
    id: 'seed' as const,
    name: 'Seed — Manual Security Assessments',
    price: '₹12,499 / month',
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
    id: 'scale' as const,
    name: 'Scale — Automated Cloud Security Monitoring',
    price: '₹32,999 / month',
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
  const { activeOrg, accessToken } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentTier = activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed';
  const trialEndsAt = activeOrg?.trial_ends_at ? new Date(activeOrg.trial_ends_at) : null;
  const daysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((trialEndsAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : null;

  const handlePlanCheckout = async (planId: 'seed' | 'scale') => {
    if (!accessToken || !activeOrg) return;
    setLoadingPlan(planId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await apiRequest<{
        orderId?: string;
        amount?: number;
        currency?: string;
        message?: string;
      }>('/api/billing/create-order', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { planTier: planId },
      });
      setStatusMsg(
        res.message ||
          `Billing order ${res.orderId || ''} prepared for ${planId.toUpperCase()} (${res.currency || 'INR'}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Unable to initiate billing checkout right now. Contact hello@securiq.co for manual invoicing.'
      );
    } finally {
      setLoadingPlan(null);
    }
  };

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

        {errorMsg && <div className="sq-alert-error">{errorMsg}</div>}
        {statusMsg && (
          <div className="sq-card" style={{ marginBottom: '16px', borderColor: 'rgba(16, 185, 129, 0.35)' }}>
            {statusMsg}
          </div>
        )}

        <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentTier;
            return (
              <section
                key={plan.id}
                className="sq-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px',
                  borderColor: isCurrent ? 'rgba(56, 189, 248, 0.35)' : undefined,
                }}
              >
                <div>
                  <div className="sq-page-head-row">
                    <h2>{plan.name}</h2>
                    {isCurrent && <span className="sq-plan-badge">CURRENT</span>}
                  </div>
                  <div className="sq-metric" style={{ fontSize: '1.65rem', margin: '0.65rem 0 0.2rem' }}>
                    {plan.price}
                  </div>
                  <div className="sq-muted" style={{ fontSize: '0.82rem', marginBottom: '0.9rem' }}>
                    {plan.trial}
                  </div>
                  <ul className="sq-muted" style={{ paddingLeft: '1.15rem', lineHeight: 1.75, margin: 0 }}>
                    {plan.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ paddingTop: '8px' }}>
                  {isCurrent ? (
                    <button
                      type="button"
                      className="sq-btn-ghost"
                      disabled
                      style={{ width: '100%', justifyContent: 'center', opacity: 0.65, cursor: 'default' }}
                    >
                      Active Plan ({plan.id.toUpperCase()})
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sq-btn-primary"
                      disabled={loadingPlan === plan.id}
                      onClick={() => void handlePlanCheckout(plan.id)}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      {loadingPlan === plan.id ? 'Preparing checkout…' : `Upgrade to ${plan.id === 'scale' ? 'Scale' : 'Seed'}`}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
