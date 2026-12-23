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
  const { activeOrg, accessToken, refreshOrganizations } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [switchingPlan, setSwitchingPlan] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentTier = activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed';
  const trialEndsAt = activeOrg?.trial_ends_at ? new Date(activeOrg.trial_ends_at) : null;
  const msLeft = trialEndsAt ? trialEndsAt.getTime() - Date.now() : 0;
  const daysLeft = trialEndsAt ? Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000))) : null;
  const isActiveTrial = activeOrg?.subscription_status === 'trialing' && msLeft > 0;

  const handleSwitchTrialPlan = async (planId: 'seed' | 'scale') => {
    if (!accessToken || !activeOrg) return;
    setSwitchingPlan(planId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await apiRequest('/api/organizations/switch-trial-plan', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { planTier: planId },
      });
      await refreshOrganizations();
      setStatusMsg(
        `Trial switched to ${planId.toUpperCase()}. Remaining trial period (${daysLeft ?? 0} ${daysLeft === 1 ? 'day' : 'days'}) is unchanged.`
      );
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Unable to switch trial plan.');
    } finally {
      setSwitchingPlan(null);
    }
  };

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
        body: { planId, currency: 'INR', interval: 'monthly' },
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
            {isActiveTrial && daysLeft !== null
              ? ` · Free trial (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining — switching plans preserves remaining trial days)`
              : activeOrg?.subscription_status === 'expired' || (trialEndsAt && msLeft <= 0 && activeOrg?.subscription_status === 'trialing')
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
            const dayLabel = `${daysLeft ?? 0} ${daysLeft === 1 ? 'day' : 'days'} left`;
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

                <div style={{ paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                    <>
                      {isActiveTrial && (
                        <button
                          type="button"
                          className="sq-btn-primary"
                          disabled={switchingPlan === plan.id}
                          onClick={() => void handleSwitchTrialPlan(plan.id)}
                          style={{ width: '100%', justifyContent: 'center' }}
                        >
                          {switchingPlan === plan.id
                            ? 'Switching trial plan…'
                            : `${plan.id === 'scale' ? 'Upgrade' : 'Downgrade'} Trial to ${plan.id === 'scale' ? 'Scale' : 'Seed'} (${dayLabel})`}
                        </button>
                      )}
                      <button
                        type="button"
                        className={isActiveTrial ? 'sq-btn-ghost' : 'sq-btn-primary'}
                        disabled={loadingPlan === plan.id}
                        onClick={() => void handlePlanCheckout(plan.id)}
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        {loadingPlan === plan.id
                          ? 'Preparing checkout…'
                          : `Subscribe to ${plan.id === 'scale' ? 'Scale' : 'Seed'}`}
                      </button>
                    </>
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
