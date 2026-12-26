import { useEffect, useState } from 'react';
import { CreditCard, Download, ShieldCheck, Trash2 } from 'lucide-react';
import WorkspaceNav from '../components/WorkspaceNav';
import { ApiError, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface BillingOverviewResponse {
  subscription: {
    orgId: string;
    orgName: string;
    role: 'owner' | 'admin' | 'member';
    planTier: 'seed' | 'scale';
    subscriptionStatus: string;
    trialStatus: string;
    trialStartedAt: string | null;
    trialEndsAt: string | null;
    hasActiveAccess: boolean;
    billingInterval: 'monthly' | 'annual';
    currency: 'INR';
    currentPriceMajor: number;
    nextBillingAt: string | null;
    nextPaymentAmountMajor: number;
    autoRenew: boolean;
    cancelAtPeriodEnd: boolean;
    cancelledAt: string | null;
  };
  usage: {
    awsAccountsUsed: number;
    awsAccountsLimit: number;
    manualScansExecuted: number;
    automatedScansExecuted: number;
    monitoringStatus: string;
    activeApiKeys: number;
    apiAccessEnabled: boolean;
    notificationsSent: number;
  };
  billingProfile: {
    billing_name: string;
    company_name: string;
    billing_email: string;
    address_line1: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    gstin: string;
  } | null;
  paymentMethods: Array<{
    id: string;
    provider: string;
    method_type: string;
    brand: string;
    last4: string;
    exp_month: number | null;
    exp_year: number | null;
    is_default: boolean;
  }>;
  invoices: Array<{
    id: string;
    invoice_number: string;
    plan_tier: string;
    billing_interval: string;
    currency: string;
    amount_major: number;
    tax_major: number;
    total_major: number;
    status: string;
    failure_reason?: string | null;
    issued_at: string;
  }>;
}

const PLANS = [
  {
    id: 'seed' as const,
    name: 'Seed — Manual Security Assessments',
    price: '₹12,499 / month',
    trial: '7-day free trial included',
    features: [
      { label: 'Up to 3 AWS accounts', included: true },
      { label: 'Manual on-demand security scans', included: true },
      { label: '0–100 Securiq Security Score & findings', included: true },
      { label: 'Terraform & AWS CLI remediation snippets', included: true },
      { label: 'Automated threat detection & EventBridge stream', included: false },
      { label: 'Slack/Email alerts, REST API keys & webhooks', included: false },
    ],
  },
  {
    id: 'scale' as const,
    name: 'Scale — Automated Cloud Security Monitoring',
    price: '₹32,999 / month',
    trial: '7-day free trial included',
    features: [
      { label: 'Up to 5 AWS accounts', included: true },
      { label: 'Manual + scheduled automated monitoring', included: true },
      { label: 'Real-time EventBridge CloudTrail stream', included: true },
      { label: 'Slack, Email & In-app security notifications', included: true },
      { label: 'API key management & REST API (/api/v1)', included: true },
      { label: 'Signed outgoing webhook event delivery', included: true },
    ],
  },
];

type PendingConfirmAction =
  | { type: 'cancel' }
  | { type: 'downgrade' }
  | { type: 'switch_trial'; target: 'seed' | 'scale' }
  | { type: 'checkout'; target: 'seed' | 'scale' };

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (import.meta.env.PROD ? 'https://securiq-backend.onrender.com' : 'http://localhost:6002');

export default function BillingPage() {
  const { activeOrg, accessToken, refreshOrganizations } = useAuth();
  const [overview, setOverview] = useState<BillingOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction | null>(null);

  // Payment method form (masked metadata only)
  const [pmBrand, setPmBrand] = useState('Visa');
  const [pmLast4, setPmLast4] = useState('');
  const [pmType, setPmType] = useState<'card' | 'upi' | 'netbanking'>('card');

  // Billing profile form
  const [profileForm, setProfileForm] = useState({
    billingName: '',
    companyName: '',
    billingEmail: '',
    addressLine1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    gstin: '',
  });

  const loadOverview = async () => {
    if (!accessToken || !activeOrg) return;
    setLoading(true);
    try {
      const res = await apiRequest<BillingOverviewResponse>('/api/billing/overview', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setOverview(res);
      if (res.billingProfile) {
        setProfileForm({
          billingName: res.billingProfile.billing_name || '',
          companyName: res.billingProfile.company_name || '',
          billingEmail: res.billingProfile.billing_email || '',
          addressLine1: res.billingProfile.address_line1 || '',
          city: res.billingProfile.city || '',
          state: res.billingProfile.state || '',
          postalCode: res.billingProfile.postal_code || '',
          country: res.billingProfile.country || 'India',
          gstin: res.billingProfile.gstin || '',
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to load billing overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, [accessToken, activeOrg?.id]);

  const sub = overview?.subscription;
  const isAdmin = sub?.role === 'owner' || sub?.role === 'admin';
  const currentTier = sub?.planTier || (activeOrg?.plan_tier === 'scale' ? 'scale' : 'seed');
  const trialEndsAt = sub?.trialEndsAt ? new Date(sub.trialEndsAt) : null;
  const msLeft = trialEndsAt ? trialEndsAt.getTime() - Date.now() : 0;
  const daysLeft = trialEndsAt ? Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000))) : null;
  const isActiveTrial = sub?.subscriptionStatus === 'trialing' && msLeft > 0;

  const executeConfirmedAction = async () => {
    if (!confirmAction || !accessToken || !activeOrg) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (confirmAction.type === 'switch_trial') {
        await apiRequest('/api/organizations/switch-trial-plan', {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
          body: { planTier: confirmAction.target },
        });
        await refreshOrganizations();
        await loadOverview();
        setStatusMsg(
          `Trial switched to ${confirmAction.target.toUpperCase()}. Remaining trial (${daysLeft ?? 0} days) preserved.`
        );
      } else if (confirmAction.type === 'checkout') {
        const res = await apiRequest<{ orderId?: string; currency?: string; message?: string }>(
          '/api/billing/create-order',
          {
            method: 'POST',
            token: accessToken,
            orgId: activeOrg.id,
            body: { planId: confirmAction.target, currency: 'INR', interval: 'monthly' },
          }
        );
        setStatusMsg(
          res.message ||
            `Razorpay order ${res.orderId || ''} created for ${confirmAction.target.toUpperCase()} (${res.currency || 'INR'}).`
        );
      } else if (confirmAction.type === 'cancel') {
        const cancelRes = await apiRequest<{ message?: string }>('/api/billing/cancel', {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
        });
        await refreshOrganizations();
        await loadOverview();
        setStatusMsg(
          cancelRes.message ||
            'Subscription cancelled. Existing AWS accounts and findings remain intact.'
        );
      } else if (confirmAction.type === 'downgrade') {
        await apiRequest('/api/billing/downgrade', {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
        });
        await refreshOrganizations();
        await loadOverview();
        setStatusMsg('Workspace downgraded to Seed (₹12,499/mo).');
      }
      setConfirmAction(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Billing action failed.');
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  const handleReactivate = async () => {
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await apiRequest('/api/billing/reactivate', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
      });
      await refreshOrganizations();
      await loadOverview();
      setStatusMsg('Auto-renewal reactivated.');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Unable to reactivate subscription.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await apiRequest('/api/billing/payment-methods', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: { provider: 'razorpay', methodType: pmType, brand: pmBrand, last4: pmLast4, isDefault: true },
      });
      setPmLast4('');
      await loadOverview();
      setStatusMsg('Masked payment method saved.');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to add payment method.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMethod = async (id: string) => {
    if (!accessToken || !activeOrg) return;
    await apiRequest(`/api/billing/payment-methods/${id}`, {
      method: 'DELETE',
      token: accessToken,
      orgId: activeOrg.id,
    });
    await loadOverview();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !activeOrg) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await apiRequest('/api/billing/profile', {
        method: 'PUT',
        token: accessToken,
        orgId: activeOrg.id,
        body: profileForm,
      });
      await loadOverview();
      setStatusMsg('Billing details and GSTIN saved.');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to save billing details.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!accessToken || !activeOrg) return;
    const res = await fetch(`${API_BASE}/api/billing/invoices/${invoiceId}/receipt`, {
      headers: { Authorization: `Bearer ${accessToken}`, 'x-org-id': activeOrg.id },
    });
    if (!res.ok) return;
    const html = await res.text();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Plan &amp; Billing Center</h1>
          <p className="sq-muted">
            Authoritative subscription state, usage meters, payment methods, GST billing profile, and invoices.
          </p>
        </div>

        {errorMsg && <div className="sq-alert-error">{errorMsg}</div>}
        {statusMsg && (
          <div className="sq-card" style={{ marginBottom: '16px', borderColor: 'rgba(16, 185, 129, 0.35)' }}>
            {statusMsg}
          </div>
        )}

        {/* A. Subscription Overview */}
        <section className="sq-card" style={{ marginBottom: '16px' }}>
          <div className="sq-page-head-row" style={{ marginBottom: '12px' }}>
            <h2>Subscription Overview</h2>
            <span className="sq-plan-badge">
              {currentTier.toUpperCase()} · {(sub?.subscriptionStatus || 'trialing').toUpperCase()}
            </span>
          </div>
          {loading ? (
            <p className="sq-muted">Loading subscription details…</p>
          ) : (
            <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <div>
                <div className="sq-muted" style={{ fontSize: '0.75rem' }}>Current Price</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                  ₹{(sub?.currentPriceMajor ?? 12499).toLocaleString('en-IN')} / {sub?.billingInterval || 'monthly'}
                </div>
              </div>
              <div>
                <div className="sq-muted" style={{ fontSize: '0.75rem' }}>Trial Status</div>
                <div style={{ fontWeight: 600 }}>
                  {isActiveTrial ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining` : (sub?.trialStatus || 'N/A').toUpperCase()}
                </div>
              </div>
              <div>
                <div className="sq-muted" style={{ fontSize: '0.75rem' }}>Next Billing Date</div>
                <div style={{ fontWeight: 600 }}>
                  {sub?.nextBillingAt ? new Date(sub.nextBillingAt).toLocaleDateString() : '—'}
                </div>
              </div>
              <div>
                <div className="sq-muted" style={{ fontSize: '0.75rem' }}>Next Payment / Auto-Renew</div>
                <div style={{ fontWeight: 600 }}>
                  ₹{(sub?.nextPaymentAmountMajor ?? 0).toLocaleString('en-IN')} · {sub?.autoRenew ? 'On' : 'Off'}
                </div>
              </div>
            </div>
          )}
          {isAdmin && sub && (
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
              {sub.cancelAtPeriodEnd || sub.subscriptionStatus === 'cancelled' ? (
                <button type="button" className="sq-btn-primary" disabled={busy} onClick={() => void handleReactivate()}>
                  Reactivate Auto-Renewal
                </button>
              ) : (
                <button
                  type="button"
                  className="sq-btn-ghost"
                  disabled={busy}
                  onClick={() => setConfirmAction({ type: 'cancel' })}
                >
                  Cancel Subscription
                </button>
              )}
              {currentTier === 'scale' && !isActiveTrial && (
                <button
                  type="button"
                  className="sq-btn-ghost"
                  disabled={busy}
                  onClick={() => setConfirmAction({ type: 'downgrade' })}
                >
                  Downgrade to Seed
                </button>
              )}
            </div>
          )}
        </section>

        {/* B. Plan Comparison */}
        <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginBottom: '16px' }}>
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
                  gap: '14px',
                  borderColor: isCurrent ? 'rgba(56, 189, 248, 0.35)' : undefined,
                }}
              >
                <div>
                  <div className="sq-page-head-row">
                    <h2>{plan.name}</h2>
                    {isCurrent && <span className="sq-plan-badge">CURRENT</span>}
                  </div>
                  <div className="sq-metric" style={{ fontSize: '1.55rem', margin: '0.5rem 0 0.2rem' }}>{plan.price}</div>
                  <div className="sq-muted" style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>{plan.trial}</div>
                  <ul className="sq-muted" style={{ paddingLeft: '1.1rem', lineHeight: 1.7, margin: 0 }}>
                    {plan.features.map((f) => (
                      <li key={f.label} style={{ opacity: f.included ? 1 : 0.5 }}>
                        {f.included ? '✓' : '✕'} {f.label}
                      </li>
                    ))}
                  </ul>
                </div>

                {isAdmin && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {isCurrent ? (
                      <button type="button" className="sq-btn-ghost" disabled style={{ width: '100%', justifyContent: 'center', opacity: 0.65 }}>
                        Active Plan ({plan.id.toUpperCase()})
                      </button>
                    ) : (
                      <>
                        {isActiveTrial && (
                          <button
                            type="button"
                            className="sq-btn-primary"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'switch_trial', target: plan.id })}
                            style={{ width: '100%', justifyContent: 'center' }}
                          >
                            {plan.id === 'scale' ? 'Upgrade' : 'Downgrade'} Trial to {plan.id.toUpperCase()} ({daysLeft}d left)
                          </button>
                        )}
                        <button
                          type="button"
                          className={isActiveTrial ? 'sq-btn-ghost' : 'sq-btn-primary'}
                          disabled={busy}
                          onClick={() => setConfirmAction({ type: 'checkout', target: plan.id })}
                          style={{ width: '100%', justifyContent: 'center' }}
                        >
                          Subscribe to {plan.id === 'scale' ? 'Scale' : 'Seed'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* C. Usage Overview */}
        {overview?.usage && (
          <section className="sq-card" style={{ marginBottom: '16px' }}>
            <h2>Usage Overview</h2>
            <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginTop: '10px' }}>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>AWS Accounts</div><strong>{overview.usage.awsAccountsUsed} / {overview.usage.awsAccountsLimit}</strong></div>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>Manual Scans</div><strong>{overview.usage.manualScansExecuted} (Unlimited)</strong></div>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>Automated Scans</div><strong>{overview.usage.automatedScansExecuted}</strong></div>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>Monitoring</div><strong>{overview.usage.monitoringStatus}</strong></div>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>Active API Keys</div><strong>{overview.usage.apiAccessEnabled ? overview.usage.activeApiKeys : 'Scale Only'}</strong></div>
              <div><div className="sq-muted" style={{ fontSize: '0.75rem' }}>Notifications</div><strong>{overview.usage.notificationsSent}</strong></div>
            </div>
          </section>
        )}

        {/* D & F. Payment Methods + Billing Details */}
        <div className="sq-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginBottom: '16px' }}>
          <section className="sq-card">
            <h2><CreditCard size={16} /> Payment Methods</h2>
            <p className="sq-muted" style={{ fontSize: '0.8rem' }}>Masked metadata only (processed via Razorpay; raw card numbers are never stored).</p>
            {(overview?.paymentMethods || []).length === 0 ? (
              <p className="sq-muted" style={{ marginTop: '10px' }}>No saved payment methods yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {overview!.paymentMethods.map((pm) => (
                  <li key={pm.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', border: '1px solid rgba(148,163,184,0.16)', borderRadius: '8px' }}>
                    <span>{pm.brand} •••• {pm.last4} ({pm.method_type}) {pm.is_default ? '· Default' : ''}</span>
                    {isAdmin && (
                      <button type="button" className="sq-icon-btn" aria-label="Remove payment method" onClick={() => void handleRemoveMethod(pm.id)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isAdmin && (
              <form onSubmit={(e) => void handleAddPaymentMethod(e)} style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                <select className="sq-input" value={pmType} onChange={(e) => setPmType(e.target.value as 'card' | 'upi' | 'netbanking')}>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="netbanking">NetBanking</option>
                </select>
                <input className="sq-input" placeholder="Brand (Visa)" value={pmBrand} onChange={(e) => setPmBrand(e.target.value)} required />
                <input className="sq-input" placeholder="Last 4 (4242)" maxLength={4} value={pmLast4} onChange={(e) => setPmLast4(e.target.value.replace(/\D/g, ''))} required />
                <button type="submit" className="sq-btn-ghost" disabled={busy}>Save Method</button>
              </form>
            )}
          </section>

          <section className="sq-card">
            <h2><ShieldCheck size={16} /> Billing &amp; GST Details</h2>
            <form onSubmit={(e) => void handleSaveProfile(e)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px' }}>
              <input className="sq-input" placeholder="Billing Name" disabled={!isAdmin} value={profileForm.billingName} onChange={(e) => setProfileForm({ ...profileForm, billingName: e.target.value })} />
              <input className="sq-input" placeholder="Company Name" disabled={!isAdmin} value={profileForm.companyName} onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })} />
              <input className="sq-input" placeholder="Billing Email" disabled={!isAdmin} value={profileForm.billingEmail} onChange={(e) => setProfileForm({ ...profileForm, billingEmail: e.target.value })} />
              <input className="sq-input" placeholder="GSTIN (optional)" disabled={!isAdmin} value={profileForm.gstin} onChange={(e) => setProfileForm({ ...profileForm, gstin: e.target.value.toUpperCase() })} />
              <input className="sq-input" placeholder="Address" style={{ gridColumn: 'span 2' }} disabled={!isAdmin} value={profileForm.addressLine1} onChange={(e) => setProfileForm({ ...profileForm, addressLine1: e.target.value })} />
              <input className="sq-input" placeholder="State" disabled={!isAdmin} value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} />
              <input className="sq-input" placeholder="Postal Code" disabled={!isAdmin} value={profileForm.postalCode} onChange={(e) => setProfileForm({ ...profileForm, postalCode: e.target.value })} />
              {isAdmin && (
                <button type="submit" className="sq-btn-primary" disabled={busy} style={{ gridColumn: 'span 2', justifyContent: 'center' }}>
                  Save Billing Details
                </button>
              )}
            </form>
          </section>
        </div>

        {/* E. Billing History & Invoices */}
        <section className="sq-card">
          <h2>Billing History &amp; Invoices</h2>
          {(overview?.invoices || []).length === 0 ? (
            <p className="sq-muted" style={{ marginTop: '8px' }}>No invoices issued yet.</p>
          ) : (
            <div className="sq-table-wrap" style={{ marginTop: '10px' }}>
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Date</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>GST</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {overview!.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="sq-mono">{inv.invoice_number}</td>
                      <td>{new Date(inv.issued_at).toLocaleDateString()}</td>
                      <td>{inv.plan_tier.toUpperCase()}</td>
                      <td>{inv.currency} {inv.amount_major}</td>
                      <td>{inv.currency} {inv.tax_major}</td>
                      <td><strong>{inv.currency} {inv.total_major}</strong></td>
                      <td>{inv.status.toUpperCase()}</td>
                      <td>
                        <button type="button" className="sq-btn-ghost" onClick={() => void handleDownloadInvoice(inv.id, inv.invoice_number)}>
                          <Download size={13} /> Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Confirmation Dialog */}
        {confirmAction && (
          <div className="sq-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setConfirmAction(null)}>
            <div className="sq-modal-card" onClick={(e) => e.stopPropagation()}>
              <h2 className="sq-modal-title">Confirm Subscription Change</h2>
              <p className="sq-modal-desc">
                {confirmAction.type === 'cancel' &&
                  'No charge on free trial. Monthly plans cancelled within 7 days or annual plans cancelled within 45 days terminate immediately with a full refund issued within 3 days. After the refund window, auto-renewal is turned off.'}
                {confirmAction.type === 'downgrade' &&
                  'Downgrading to Seed (₹12,499/mo) limits AWS accounts to 3 and disables automated monitoring, API keys, and webhooks.'}
                {confirmAction.type === 'switch_trial' &&
                  `Switching trial to ${confirmAction.target.toUpperCase()} takes effect immediately and preserves your remaining ${daysLeft ?? 0} trial days.`}
                {confirmAction.type === 'checkout' &&
                  `Proceed to create a Razorpay checkout order for ${confirmAction.target.toUpperCase()} (${confirmAction.target === 'scale' ? '₹32,999/mo' : '₹12,499/mo'}).`}
              </p>
              <div className="sq-modal-actions">
                <button type="button" className="sq-btn-primary" disabled={busy} onClick={() => void executeConfirmedAction()}>
                  {busy ? 'Processing…' : 'Confirm'}
                </button>
                <button type="button" className="sq-btn-ghost" disabled={busy} onClick={() => setConfirmAction(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
