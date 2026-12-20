import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
} from 'lucide-react';
import { z } from 'zod';
import { apiRequest, ApiError, getSupabaseClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const passwordSchema = z
  .string()
  .min(8, 'New password must be at least 8 characters.')
  .regex(/[A-Z]/, 'New password must include an uppercase letter.')
  .regex(/[0-9]/, 'New password must include a number.')
  .regex(/[^A-Za-z0-9]/, 'New password must include a special character.');

interface OnboardingInfo {
  orgId: string;
  externalId: string;
  quickCreateUrl: string;
}

const STEP_LABELS = [
  'Profile & Password',
  'Workspace Creation',
  'AWS Account Setup',
  'Final Dashboard',
];

const STORAGE_KEY = 'securiq_onboarding_step_v1';

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, accessToken, loading, activeOrg, createOrganization, signOut } = useAuth();

  const mustChangePassword = Boolean(user?.user_metadata?.must_change_password);
  const metaPlan = user?.user_metadata?.selected_plan === 'scale' ? 'scale' : 'seed';

  const [step, setStep] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_KEY));
      if (saved >= 1 && saved <= 4) return saved;
    } catch {
      // Ignore storage error
    }
    return 1;
  });

  // Step 1 state
  const [firstName, setFirstName] = useState(String(user?.user_metadata?.first_name || ''));
  const [lastName, setLastName] = useState(String(user?.user_metadata?.last_name || ''));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Step 2 state
  const [workspaceName, setWorkspaceName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('2-10');
  const [selectedPlan, setSelectedPlan] = useState<'seed' | 'scale'>(metaPlan);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);

  // Step 3 state
  const [onboarding, setOnboarding] = useState<OnboardingInfo | null>(null);
  const [alias, setAlias] = useState('Production AWS');
  const [roleArn, setRoleArn] = useState('');
  const [awsConnected, setAwsConnected] = useState(false);
  const [submittingAws, setSubmittingAws] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const persistStep = (next: number) => {
    setStep(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Ignore storage error
    }
    if (accessToken && activeOrg) {
      void apiRequest('/api/organizations/onboarding', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { onboardingStep: next },
      }).catch(() => undefined);
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (mustChangePassword && step !== 1) {
      setStep(1);
    }
  }, [mustChangePassword, step]);

  useEffect(() => {
    if (!accessToken || !activeOrg || step !== 3) return;
    apiRequest<OnboardingInfo>('/api/aws/onboarding', {
      token: accessToken,
      orgId: activeOrg.id,
    })
      .then((res) => setOnboarding(res))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Failed to load AWS onboarding.')
      );
  }, [accessToken, activeOrg?.id, step]);

  const handleStep1Submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }

    if (mustChangePassword || newPassword.length > 0) {
      if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      const parsed = passwordSchema.safeParse(newPassword);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Password does not meet complexity rules.');
        return;
      }
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload: { password?: string; data: Record<string, unknown> } = {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          must_change_password: false,
          onboarding_step: activeOrg ? 3 : 2,
        },
      };
      if (newPassword.length > 0) {
        payload.password = newPassword;
      }
      const { error: updateErr } = await supabase.auth.updateUser(payload);
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Profile saved and password updated.');
      persistStep(activeOrg ? 3 : 2);
    } catch {
      setError('Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleStep2Submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (activeOrg) {
      persistStep(3);
      return;
    }
    if (!workspaceName.trim()) {
      setError('Workspace name is required.');
      return;
    }
    setCreatingWorkspace(true);
    try {
      await createOrganization(workspaceName.trim(), selectedPlan, {
        companyName: companyName.trim() || workspaceName.trim(),
        companyWebsite: companyWebsite.trim() || undefined,
        industry: industry.trim() || undefined,
        companySize,
      });
      setSuccess('Workspace created.');
      persistStep(3);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create workspace.');
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const handleConnectAws = async (e: FormEvent) => {
    e.preventDefault();
    if (!onboarding || !activeOrg) return;
    setSubmittingAws(true);
    setError('');
    setSuccess('');

    try {
      const connected = await apiRequest<{ account?: { id: string } }>('/api/aws/connect', {
        method: 'POST',
        token: accessToken,
        orgId: activeOrg.id,
        body: {
          alias: alias.trim() || 'Production AWS',
          roleArn: roleArn.trim(),
          externalId: onboarding.externalId,
        },
      });
      if (connected?.account?.id) {
        await apiRequest('/api/scan', {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
          body: { awsAccountId: connected.account.id },
        }).catch(() => undefined);
      }
      setAwsConnected(true);
      setSuccess('AWS account validated and connected.');
      persistStep(4);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to validate RoleArn.');
    } finally {
      setSubmittingAws(false);
    }
  };

  const handleFinish = async () => {
    if (accessToken && activeOrg) {
      await apiRequest('/api/organizations/onboarding', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { onboardingStep: 4, completed: true },
      }).catch(() => undefined);
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.updateUser({ data: { onboarding_completed: true } }).catch(() => undefined);
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    navigate('/dashboard');
  };

  const handleCopyExternalId = async () => {
    if (!onboarding?.externalId) return;
    await navigator.clipboard.writeText(onboarding.externalId);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  if (loading) {
    return (
      <div className="sq-page-shell">
        <p className="sq-muted" style={{ padding: '2rem' }}>Loading onboarding...</p>
      </div>
    );
  }

  const effectivePlan = activeOrg?.plan_tier === 'scale' ? 'scale' : selectedPlan;

  return (
    <div className="sq-page-shell" style={{ display: 'block', padding: '2rem 1.25rem' }}>
      <div style={{ maxWidth: '820px', margin: '0 auto' }}>
        <div className="sq-page-head-row" style={{ marginBottom: '1.5rem' }}>
          <img
            src="/logo.png"
            alt="SECURIQ"
            height={28}
            style={{ display: 'block', filter: 'invert(1) hue-rotate(180deg) brightness(1.08)' }}
          />
          <button type="button" className="sq-btn-ghost" onClick={signOut}>
            Sign Out
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1.75rem' }}>
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const isActive = num === step;
            const isDone = num < step;
            return (
              <div
                key={label}
                style={{
                  padding: '0.65rem 0.75rem',
                  borderRadius: '10px',
                  border: `1px solid ${isActive ? '#f97316' : isDone ? 'rgba(16,185,129,0.45)' : 'rgba(255,255,255,0.08)'}`,
                  background: isActive ? 'rgba(249,115,22,0.1)' : '#111114',
                }}
              >
                <div style={{ fontSize: '0.72rem', color: isDone ? '#34d399' : isActive ? '#fb923c' : '#71717a', fontWeight: 700 }}>
                  STEP {num} OF 4
                </div>
                <div style={{ fontSize: '0.82rem', color: isActive || isDone ? '#fafafa' : '#a1a1aa', fontWeight: 600, marginTop: '0.15rem' }}>
                  {label}
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="sq-alert sq-alert-error" style={{ marginBottom: '1rem' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="sq-alert sq-alert-success" style={{ marginBottom: '1rem' }}>
            <CheckCircle2 size={16} />
            <span>{success}</span>
          </div>
        )}

        {/* STEP 1: Profile & Password */}
        {step === 1 && (
          <section className="sq-card">
            <h2><KeyRound size={18} /> Step 1: User Profile &amp; Password</h2>
            <p className="sq-muted" style={{ marginBottom: '1rem' }}>
              Confirm your name and replace your one-time temporary password with a permanent password.
            </p>
            <form onSubmit={handleStep1Submit} className="sq-form-stack">
              <div>
                <label className="sq-label">Registered Email (read-only)</label>
                <input type="email" className="sq-input" value={user?.email || ''} disabled />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="sq-label">First Name</label>
                  <input type="text" className="sq-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                </div>
                <div>
                  <label className="sq-label">Last Name</label>
                  <input type="text" className="sq-input" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                </div>
              </div>
              <div>
                <label className="sq-label">New Password {mustChangePassword ? '(required)' : '(optional)'}</label>
                <input
                  type="password"
                  className="sq-input"
                  placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required={mustChangePassword}
                />
              </div>
              <div>
                <label className="sq-label">Confirm Password</label>
                <input
                  type="password"
                  className="sq-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required={mustChangePassword || newPassword.length > 0}
                />
              </div>
              <button type="submit" className="sq-btn-primary" disabled={savingProfile}>
                <span>{savingProfile ? 'Saving...' : 'Continue to Workspace'}</span>
                <ArrowRight size={15} />
              </button>
            </form>
          </section>
        )}

        {/* STEP 2: Workspace Creation */}
        {step === 2 && (
          <section className="sq-card">
            <h2><Building2 size={18} /> Step 2: Workspace Creation</h2>
            <p className="sq-muted" style={{ marginBottom: '1rem' }}>
              Create your isolated Securiq workspace linked to your 7-day free trial.
            </p>
            <form onSubmit={handleStep2Submit} className="sq-form-stack">
              <div>
                <label className="sq-label">Workspace Name</label>
                <input type="text" className="sq-input" placeholder="e.g. Acme Production" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="sq-label">Company Name</label>
                  <input type="text" className="sq-input" placeholder="e.g. Acme Inc." value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </div>
                <div>
                  <label className="sq-label">Company Website (optional)</label>
                  <input type="url" className="sq-input" placeholder="https://acme.com" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="sq-label">Industry (optional)</label>
                  <input type="text" className="sq-input" placeholder="e.g. SaaS, Fintech" value={industry} onChange={(e) => setIndustry(e.target.value)} />
                </div>
                <div>
                  <label className="sq-label">Company Size (optional)</label>
                  <select className="sq-input" value={companySize} onChange={(e) => setCompanySize(e.target.value)}>
                    <option value="2-10">2–10 employees</option>
                    <option value="11-50">11–50 employees</option>
                    <option value="51-200">51–200 employees</option>
                    <option value="200+">200+ employees</option>
                  </select>
                </div>
              </div>
              {!activeOrg && (
                <div>
                  <label className="sq-label">Selected 7-Day Trial Plan</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.35rem' }}>
                    <button type="button" className={selectedPlan === 'seed' ? 'sq-btn-primary' : 'sq-btn-ghost'} onClick={() => setSelectedPlan('seed')}>
                      Seed ($149/mo · 3 AWS)
                    </button>
                    <button type="button" className={selectedPlan === 'scale' ? 'sq-btn-primary' : 'sq-btn-ghost'} onClick={() => setSelectedPlan('scale')}>
                      Scale ($399/mo · 5 AWS)
                    </button>
                  </div>
                </div>
              )}
              <div className="sq-row" style={{ gap: '0.75rem' }}>
                <button type="button" className="sq-btn-ghost" onClick={() => persistStep(1)}>
                  <ArrowLeft size={15} /> Back
                </button>
                <button type="submit" className="sq-btn-primary" disabled={creatingWorkspace}>
                  <span>{creatingWorkspace ? 'Creating...' : 'Continue to AWS Setup'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 3: AWS Account Setup */}
        {step === 3 && (
          <section className="sq-card">
            <h2><Cloud size={18} /> Step 3: AWS Account Setup (Read-Only)</h2>
            <p className="sq-muted" style={{ marginBottom: '1rem' }}>
              Securiq uses read-only AWS IAM roles via CloudFormation (SecurityAudit + ViewOnlyAccess) with a server-locked ExternalId. No static access keys are ever requested.
              Your <strong>{effectivePlan.toUpperCase()}</strong> plan supports up to <strong>{effectivePlan === 'scale' ? 5 : 3}</strong> AWS accounts.
            </p>
            {onboarding && (
              <div className="sq-ext-box" style={{ marginBottom: '1rem' }}>
                <span className="sq-label">Server-Generated ExternalId</span>
                <div className="sq-ext-row">
                  <code className="sq-mono">{onboarding.externalId}</code>
                  <button type="button" className="sq-copy-btn" onClick={handleCopyExternalId}>
                    {copiedId ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <a href={onboarding.quickCreateUrl} target="_blank" rel="noopener noreferrer" className="sq-btn-ghost" style={{ marginTop: '0.75rem' }}>
                  <Cloud size={15} />
                  <span>Launch CloudFormation Stack in AWS</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            )}
            <form onSubmit={handleConnectAws} className="sq-form-stack">
              <div>
                <label className="sq-label">Account Alias</label>
                <input type="text" className="sq-input" value={alias} onChange={(e) => setAlias(e.target.value)} required />
              </div>
              <div>
                <label className="sq-label">IAM Role ARN</label>
                <input
                  type="text"
                  className="sq-input sq-mono"
                  placeholder="arn:aws:iam::123456789012:role/SecuriqReadOnlyRole"
                  value={roleArn}
                  onChange={(e) => setRoleArn(e.target.value)}
                  required
                />
              </div>
              <div className="sq-row" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="sq-btn-ghost" onClick={() => persistStep(2)}>
                  <ArrowLeft size={15} /> Back
                </button>
                <button type="submit" className="sq-btn-primary" disabled={submittingAws}>
                  <span>{submittingAws ? 'Validating Role...' : 'Validate & Connect AWS'}</span>
                  <ArrowRight size={15} />
                </button>
                <button type="button" className="sq-btn-ghost" onClick={() => persistStep(4)}>
                  Skip (pending connection)
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 4: Final Dashboard Summary */}
        {step === 4 && (
          <section className="sq-card">
            <h2><LayoutDashboard size={18} /> Step 4: You&apos;re Ready</h2>
            <p className="sq-muted" style={{ marginBottom: '1rem' }}>
              Workspace: <strong>{activeOrg?.name || workspaceName || 'Securiq Workspace'}</strong> · Plan:{' '}
              <strong>{effectivePlan.toUpperCase()} (7-Day Free Trial)</strong>
            </p>
            <div className="sq-alert sq-alert-success" style={{ marginBottom: '1rem' }}>
              <CheckCircle2 size={16} />
              <span>
                {awsConnected
                  ? 'AWS account connected and initial assessment initiated.'
                  : 'AWS connection is pending — you can connect your AWS account anytime from the dashboard.'}
              </span>
            </div>
            <ul className="sq-muted" style={{ paddingLeft: '1.2rem', lineHeight: 1.8, marginBottom: '1.25rem' }}>
              {effectivePlan === 'scale' ? (
                <>
                  <li>Up to 5 connected AWS accounts</li>
                  <li>Automated scheduled threat detection &amp; security events</li>
                  <li>Slack, email, and in-app notifications</li>
                  <li>Developer API keys (<code>/api/v1/*</code>) &amp; signed webhooks</li>
                </>
              ) : (
                <>
                  <li>Up to 3 connected AWS accounts</li>
                  <li>Manual on-demand security scans &amp; 0–100 Securiq Score</li>
                  <li>Findings, severity details &amp; remediation guidance</li>
                  <li>Upgrade to Scale anytime for automation, alerts, API keys &amp; webhooks</li>
                </>
              )}
            </ul>
            <div className="sq-row" style={{ gap: '0.75rem' }}>
              <button type="button" className="sq-btn-ghost" onClick={() => persistStep(3)}>
                <ArrowLeft size={15} /> Back
              </button>
              <button type="button" className="sq-btn-primary" onClick={handleFinish}>
                <span>Enter Dashboard</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
