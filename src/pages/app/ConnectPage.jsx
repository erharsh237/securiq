import React, { useEffect, useState } from 'react';
import { Cloud, ExternalLink, Copy, Check, AlertCircle, CheckCircle2, Building2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/appApi';
import { useAppAuth } from '../../context/AppAuthContext';
import './AppPages.css';

export default function ConnectPage({ onNavigate }) {
  const {
    user,
    accessToken,
    loading,
    organizations,
    activeOrg,
    selectOrg,
    createOrganization,
    signInWithOAuth,
    signOut,
  } = useAppAuth();

  const [selectedPlan] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('plan') || 'free';
  });

  const [orgName, setOrgName] = useState('');
  const [onboarding, setOnboarding] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [alias, setAlias] = useState('Production AWS');
  const [roleArn, setRoleArn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const loadOnboardingAndAccounts = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const [onb, accts] = await Promise.all([
        apiRequest('/api/aws/onboarding', { token: accessToken, orgId: activeOrg.id }),
        apiRequest('/api/aws/accounts', { token: accessToken, orgId: activeOrg.id }),
      ]);
      setOnboarding(onb);
      setAccounts(accts.accounts || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load AWS onboarding.');
    }
  };

  useEffect(() => {
    loadOnboardingAndAccounts();
  }, [accessToken, activeOrg?.id]);

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    setError('');
    try {
      await createOrganization(orgName.trim());
      setOrgName('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create organization.');
    }
  };

  const handleConnectAws = async (e) => {
    e.preventDefault();
    if (!onboarding || !activeOrg) return;
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await apiRequest('/api/aws/connect', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: {
          alias: alias.trim() || 'Primary AWS',
          roleArn: roleArn.trim(),
          externalId: onboarding.externalId,
        },
      });
      setSuccess('Read-only AWS IAM Role validated and connected.');
      setRoleArn('');
      await loadOnboardingAndAccounts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to validate RoleArn.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyExternalId = async () => {
    if (!onboarding?.externalId) return;
    await navigator.clipboard.writeText(onboarding.externalId);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="sq-app-wrapper">
      <div className="sq-app-container">
        <div className="sq-app-subnav">
          <div className="sq-app-tabs">
            <button type="button" className="sq-app-tab active" onClick={() => onNavigate('app-connect')}>
              Connect AWS
            </button>
            <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-dashboard')}>
              Dashboard
            </button>
            <button type="button" className="sq-app-tab" onClick={() => onNavigate('app-report')}>
              Trust Report
            </button>
          </div>
          {user && (
            <button type="button" className="sq-app-btn-secondary" onClick={signOut}>
              Sign Out
            </button>
          )}
        </div>

        <div className="sq-app-head">
          <div>
            <h1>Connect Your AWS Account (Read-Only)</h1>
            <p className="sq-app-muted">
              Selected onboarding plan: <strong style={{ textTransform: 'uppercase' }}>{selectedPlan}</strong> · Zero static IAM keys. Deploy a 1-click CloudFormation stack locked to your ExternalId.
            </p>
          </div>
        </div>

        {error && (
          <div className="sq-app-alert sq-app-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="sq-app-alert sq-app-alert-success">
            <CheckCircle2 size={16} />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="sq-app-card"><p className="sq-app-muted">Loading session...</p></div>
        ) : !user ? (
          <div className="sq-app-card">
            <h2>1. Sign in to get started</h2>
            <p className="sq-app-muted">Authenticate with Google or GitHub OAuth to create your Securiq workspace.</p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="button" className="sq-app-btn-primary" onClick={() => signInWithOAuth('google')}>
                Continue with Google
              </button>
              <button type="button" className="sq-app-btn-secondary" onClick={() => signInWithOAuth('github')}>
                Continue with GitHub
              </button>
            </div>
          </div>
        ) : !activeOrg ? (
          <div className="sq-app-card">
            <h2><Building2 size={18} /> Create Your Organization</h2>
            <form onSubmit={handleCreateOrg} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="sq-app-input"
                style={{ maxWidth: '340px' }}
                placeholder="e.g. Acme SaaS Inc."
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
              />
              <button type="submit" className="sq-app-btn-primary">Create Organization</button>
            </form>
          </div>
        ) : (
          <div className="sq-app-grid-2">
            <div className="sq-app-card">
              <div>
                <label htmlFor="sq-org-select" className="sq-app-label">Workspace</label>
                <select
                  id="sq-org-select"
                  className="sq-app-select"
                  value={activeOrg.id}
                  onChange={(e) => selectOrg(e.target.value)}
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} ({o.plan_tier.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <h2>Step 1: Launch Read-Only Stack in AWS</h2>
              <p className="sq-app-muted">
                Creates <code>SecuriqReadOnlyRole</code> with AWS-managed <code>SecurityAudit</code> and <code>ViewOnlyAccess</code> policies locked to your ExternalId.
              </p>

              {onboarding && (
                <>
                  <div className="sq-app-box">
                    <span className="sq-app-label">Server-Generated ExternalId</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <code style={{ fontSize: '0.84rem' }}>{onboarding.externalId}</code>
                      <button type="button" className="sq-app-btn-secondary" onClick={handleCopyExternalId}>
                        {copiedId ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedId ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <a
                    href={onboarding.quickCreateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sq-app-btn-primary"
                  >
                    <Cloud size={16} />
                    <span>Launch Read-Only Stack in AWS</span>
                    <ExternalLink size={14} />
                  </a>
                </>
              )}
            </div>

            <div className="sq-app-card">
              <h2>Step 2: Paste Resulting RoleArn</h2>
              <form onSubmit={handleConnectAws} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label htmlFor="sq-aws-alias" className="sq-app-label">Account Alias</label>
                  <input
                    id="sq-aws-alias"
                    type="text"
                    className="sq-app-input"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="sq-aws-rolearn" className="sq-app-label">IAM Role ARN</label>
                  <input
                    id="sq-aws-rolearn"
                    type="text"
                    className="sq-app-input"
                    placeholder="arn:aws:iam::123456789012:role/SecuriqReadOnlyRole"
                    value={roleArn}
                    onChange={(e) => setRoleArn(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="sq-app-btn-primary" disabled={submitting}>
                  {submitting ? 'Validating STS AssumeRole...' : 'Validate & Connect AWS'}
                </button>
              </form>

              {accounts.length > 0 && (
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span className="sq-app-label">Connected AWS Accounts</span>
                  {accounts.map((acc) => (
                    <div key={acc.id} className="sq-app-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                      <div>
                        <strong>{acc.alias}</strong>
                        <div className="sq-app-muted">{acc.aws_account_id} · {acc.status}</div>
                      </div>
                      <button type="button" className="sq-app-btn-secondary" onClick={() => onNavigate('app-dashboard')}>
                        Open Dashboard
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
