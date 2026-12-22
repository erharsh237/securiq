import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  Info,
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
  const [showPwPolicy, setShowPwPolicy] = useState(false);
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
    setSelectedPlan(metaPlan);
  }, [metaPlan]);

  const onboardingCompleted =
    Boolean(user?.user_metadata?.onboarding_completed) && !mustChangePassword;

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
      return;
    }
    if (!loading && user && onboardingCompleted) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, user, onboardingCompleted, navigate]);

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

  if (loading || onboardingCompleted) {
    return (
      <div style={{ minHeight: '100vh', background: '#09090b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a1a1aa', fontSize: '0.875rem', fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
        Loading…
      </div>
    );
  }

  const effectivePlan = activeOrg?.plan_tier === 'scale' ? 'scale' : selectedPlan;

  const s = {
    page: {
      minHeight: '100vh',
      background: '#09090b',
      color: '#e4e4e7',
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      WebkitFontSmoothing: 'antialiased' as const,
      display: 'flex',
      flexDirection: 'column' as const,
    },
    topbar: {
      width: '100%',
      maxWidth: '960px',
      margin: '0 auto',
      padding: '1.5rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    wordmark: {
      fontSize: '15px',
      fontWeight: 800,
      letterSpacing: '0.06em',
      color: '#fafafa',
    },
    signOutBtn: {
      background: 'transparent',
      border: 'none',
      color: '#a1a1aa',
      fontSize: '0.8125rem',
      fontWeight: 500,
      cursor: 'pointer',
      padding: '0.35rem 0.5rem',
      borderRadius: '6px',
    },
    main: {
      width: '100%',
      maxWidth: '460px',
      margin: '0 auto',
      padding: '2.5rem 1.5rem 4rem',
      flex: 1,
    },
    progressMeta: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontSize: '0.75rem',
      color: '#a1a1aa',
      marginBottom: '0.55rem',
      fontWeight: 500,
    },
    progressTrack: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '6px',
      marginBottom: '2.25rem',
    },
    h1: {
      margin: '0 0 0.5rem',
      fontSize: '1.5rem',
      fontWeight: 600,
      letterSpacing: '-0.025em',
      lineHeight: 1.25,
      color: '#fafafa',
    },
    subtitle: {
      margin: '0 0 1.75rem',
      fontSize: '0.9rem',
      lineHeight: 1.55,
      color: '#a1a1aa',
    },
    form: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '1.1rem',
    },
    label: {
      display: 'block',
      fontSize: '0.8125rem',
      fontWeight: 500,
      color: '#d4d4d8',
      marginBottom: '0.375rem',
    },
    input: {
      width: '100%',
      boxSizing: 'border-box' as const,
      padding: '0.625rem 0.75rem',
      fontSize: '0.875rem',
      color: '#fafafa',
      background: '#111114',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      borderRadius: '8px',
      outline: 'none',
    },
    inputDisabled: {
      width: '100%',
      boxSizing: 'border-box' as const,
      padding: '0.625rem 0.75rem',
      fontSize: '0.875rem',
      color: '#71717a',
      background: 'rgba(255, 255, 255, 0.03)',
      border: '1px solid rgba(255, 255, 255, 0.07)',
      borderRadius: '8px',
      cursor: 'not-allowed',
    },
    btnPrimary: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.45rem',
      padding: '0.7rem 1.25rem',
      fontSize: '0.875rem',
      fontWeight: 600,
      color: '#09090b',
      background: '#fafafa',
      border: '1px solid #fafafa',
      borderRadius: '8px',
      cursor: 'pointer',
      textDecoration: 'none',
    },
    btnSecondary: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.4rem',
      padding: '0.65rem 1rem',
      fontSize: '0.875rem',
      fontWeight: 500,
      color: '#e4e4e7',
      background: '#111114',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      borderRadius: '8px',
      cursor: 'pointer',
      textDecoration: 'none',
    },
    alertErr: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.7rem 0.875rem',
      borderRadius: '8px',
      background: 'rgba(239, 68, 68, 0.1)',
      border: '1px solid rgba(239, 68, 68, 0.25)',
      color: '#fca5a5',
      fontSize: '0.8125rem',
      marginBottom: '1.25rem',
    },
    alertOk: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.7rem 0.875rem',
      borderRadius: '8px',
      background: 'rgba(255, 255, 255, 0.05)',
      border: '1px solid rgba(255, 255, 255, 0.12)',
      color: '#fafafa',
      fontSize: '0.8125rem',
      marginBottom: '1.25rem',
    },
    row2: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '0.75rem',
    },
    extBox: {
      padding: '0.9rem 1rem',
      background: '#111114',
      border: '1px solid rgba(255, 255, 255, 0.09)',
      borderRadius: '10px',
      marginBottom: '1.25rem',
    },
    mono: {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      fontSize: '0.8125rem',
    },
  };

  return (
    <div style={s.page}>
      <header style={s.topbar}>
        <span style={s.wordmark}>SECURIQ.</span>
        <button type="button" style={s.signOutBtn} onClick={signOut}>
          Sign out
        </button>
      </header>

      <main style={s.main}>
        {/* Minimal 4-segment progress bar */}
        <div style={s.progressMeta}>
          <span>{STEP_LABELS[step - 1]}</span>
          <span>Step {step} of 4</span>
        </div>
        <div style={s.progressTrack} aria-label="Onboarding progress">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const filled = num <= step;
            return (
              <div
                key={label}
                style={{
                  height: '3px',
                  borderRadius: '999px',
                  background: filled ? '#fafafa' : 'rgba(255, 255, 255, 0.12)',
                  transition: 'background 200ms ease',
                }}
              />
            );
          })}
        </div>

        {error && (
          <div style={s.alertErr} role="alert">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div style={s.alertOk} role="status">
            <CheckCircle2 size={15} />
            <span>{success}</span>
          </div>
        )}

        {/* STEP 1: Profile & Password */}
        {step === 1 && (
          <section>
            <h1 style={s.h1}>Set up your account</h1>
            <p style={s.subtitle}>
              Confirm your name and replace your temporary password with a permanent one.
            </p>
            <form onSubmit={handleStep1Submit} style={s.form}>
              <div>
                <label style={s.label}>Email</label>
                <input type="email" style={s.inputDisabled} value={user?.email || ''} disabled />
              </div>
              <div style={s.row2}>
                <div>
                  <label style={s.label}>First name</label>
                  <input type="text" style={s.input} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                </div>
                <div>
                  <label style={s.label}>Last name</label>
                  <input type="text" style={s.input} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.375rem', position: 'relative' }}>
                  <label style={{ ...s.label, marginBottom: 0 }}>
                    New password{!mustChangePassword ? ' (optional)' : ''}
                  </label>
                  <button
                    type="button"
                    aria-label="Password requirements"
                    onMouseEnter={() => setShowPwPolicy(true)}
                    onMouseLeave={() => setShowPwPolicy(false)}
                    onFocus={() => setShowPwPolicy(true)}
                    onBlur={() => setShowPwPolicy(false)}
                    onClick={() => setShowPwPolicy((v) => !v)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: '#71717a',
                      cursor: 'pointer',
                    }}
                  >
                    <Info size={14} />
                  </button>
                  {showPwPolicy && (
                    <div
                      role="tooltip"
                      style={{
                        position: 'absolute',
                        bottom: 'calc(100% + 8px)',
                        left: 0,
                        zIndex: 30,
                        width: '240px',
                        padding: '0.65rem 0.75rem',
                        borderRadius: '8px',
                        background: '#18181b',
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                        fontSize: '0.75rem',
                        color: '#d4d4d8',
                        lineHeight: 1.55,
                      }}
                    >
                      <div style={{ fontWeight: 600, color: '#fafafa', marginBottom: '0.3rem' }}>
                        Password policy
                      </div>
                      {[
                        { label: 'At least 8 characters', ok: newPassword.length >= 8 },
                        { label: 'One uppercase letter', ok: /[A-Z]/.test(newPassword) },
                        { label: 'One number', ok: /[0-9]/.test(newPassword) },
                        { label: 'One special character', ok: /[^A-Za-z0-9]/.test(newPassword) },
                      ].map((rule) => (
                        <div key={rule.label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: rule.ok ? '#34d399' : '#a1a1aa' }}>
                          <span style={{ fontSize: '0.7rem' }}>{rule.ok ? '✓' : '•'}</span>
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  type="password"
                  style={s.input}
                  placeholder="Min 8 chars, uppercase, number, symbol"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onFocus={() => setShowPwPolicy(true)}
                  onBlur={() => setShowPwPolicy(false)}
                  required={mustChangePassword}
                />
              </div>
              <div>
                <label style={s.label}>Confirm password</label>
                <input
                  type="password"
                  style={s.input}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required={mustChangePassword || newPassword.length > 0}
                />
              </div>
              <button
                type="submit"
                style={{ ...s.btnPrimary, width: '100%', marginTop: '0.5rem', opacity: savingProfile ? 0.7 : 1 }}
                disabled={savingProfile}
              >
                <span>{savingProfile ? 'Saving…' : 'Continue'}</span>
                <ArrowRight size={15} />
              </button>
            </form>
          </section>
        )}

        {/* STEP 2: Workspace Creation */}
        {step === 2 && (
          <section>
            <h1 style={s.h1}>Create your workspace</h1>
            <p style={s.subtitle}>
              Set up your isolated Securiq workspace for your 7-day free trial.
            </p>
            <form onSubmit={handleStep2Submit} style={s.form}>
              <div>
                <label style={s.label}>Workspace name</label>
                <input type="text" style={s.input} placeholder="e.g. Acme Production" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} required />
              </div>
              <div style={s.row2}>
                <div>
                  <label style={s.label}>Company name</label>
                  <input type="text" style={s.input} placeholder="e.g. Acme Inc." value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </div>
                <div>
                  <label style={s.label}>Website (optional)</label>
                  <input type="url" style={s.input} placeholder="https://acme.com" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} />
                </div>
              </div>
              <div style={s.row2}>
                <div>
                  <label style={s.label}>Industry (optional)</label>
                  <input type="text" style={s.input} placeholder="e.g. SaaS, Fintech" value={industry} onChange={(e) => setIndustry(e.target.value)} />
                </div>
                <div>
                  <label style={s.label}>Company size</label>
                  <select style={s.input} value={companySize} onChange={(e) => setCompanySize(e.target.value)}>
                    <option value="2-10">2–10 employees</option>
                    <option value="11-50">11–50 employees</option>
                    <option value="51-200">51–200 employees</option>
                    <option value="200+">200+ employees</option>
                  </select>
                </div>
              </div>
              {!activeOrg && (
                <div>
                  <label style={s.label}>Trial plan</label>
                  <input
                    type="text"
                    style={s.inputDisabled}
                    value={
                      selectedPlan === 'scale'
                        ? 'Scale · $399/mo (7-day free trial)'
                        : 'Seed · $149/mo (7-day free trial)'
                    }
                    disabled
                    readOnly
                  />
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.5rem' }}>
                <button type="button" style={s.btnSecondary} onClick={() => persistStep(1)}>
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="submit"
                  style={{ ...s.btnPrimary, flex: 1, opacity: creatingWorkspace ? 0.7 : 1 }}
                  disabled={creatingWorkspace}
                >
                  <span>{creatingWorkspace ? 'Creating…' : 'Continue'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 3: AWS Account Setup */}
        {step === 3 && (
          <section>
            <h1 style={s.h1}>Connect AWS (read-only)</h1>
            <p style={s.subtitle}>
              Use CloudFormation to grant read-only IAM access with a locked ExternalId. No static keys are requested. Your <strong>{effectivePlan === 'scale' ? 'Scale' : 'Seed'}</strong> plan supports up to {effectivePlan === 'scale' ? 5 : 3} accounts.
            </p>
            {onboarding && (
              <div style={s.extBox}>
                <span style={{ ...s.label, fontSize: '0.75rem', color: '#a1a1aa' }}>ExternalId</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <code style={{ ...s.mono, color: '#fafafa', overflowWrap: 'anywhere' }}>{onboarding.externalId}</code>
                  <button type="button" style={{ ...s.btnSecondary, padding: '0.35rem 0.65rem', fontSize: '0.75rem' }} onClick={handleCopyExternalId}>
                    {copiedId ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <a
                  href={onboarding.quickCreateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ ...s.btnSecondary, width: '100%', marginTop: '0.75rem', boxSizing: 'border-box' }}
                >
                  <Cloud size={14} />
                  <span>Launch CloudFormation stack</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            )}
            <form onSubmit={handleConnectAws} style={s.form}>
              <div>
                <label style={s.label}>Account alias</label>
                <input type="text" style={s.input} value={alias} onChange={(e) => setAlias(e.target.value)} required />
              </div>
              <div>
                <label style={s.label}>IAM Role ARN</label>
                <input
                  type="text"
                  style={{ ...s.input, ...s.mono }}
                  placeholder="arn:aws:iam::123456789012:role/SecuriqReadOnlyRole"
                  value={roleArn}
                  onChange={(e) => setRoleArn(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.5rem' }}>
                <button type="button" style={s.btnSecondary} onClick={() => persistStep(2)}>
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="submit"
                  style={{ ...s.btnPrimary, flex: 1, opacity: submittingAws ? 0.7 : 1 }}
                  disabled={submittingAws}
                >
                  <span>{submittingAws ? 'Validating…' : 'Validate & connect'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => persistStep(4)}
                style={{ background: 'transparent', border: 'none', color: '#a1a1aa', fontSize: '0.8125rem', cursor: 'pointer', padding: '0.25rem', alignSelf: 'center' }}
              >
                Skip for now
              </button>
            </form>
          </section>
        )}

        {/* STEP 4: Final Dashboard Summary */}
        {step === 4 && (
          <section>
            <h1 style={s.h1}>You&rsquo;re ready</h1>
            <p style={s.subtitle}>
              Workspace <strong>{activeOrg?.name || workspaceName || 'Securiq Workspace'}</strong> is set up on the <strong>{effectivePlan === 'scale' ? 'Scale' : 'Seed'}</strong> 7-day free trial.
            </p>
            <div style={s.extBox}>
              <div style={{ fontSize: '0.8125rem', color: '#fafafa', marginBottom: '0.75rem', fontWeight: 500 }}>
                {awsConnected
                  ? 'AWS account connected and initial scan started.'
                  : 'AWS connection is pending — you can connect anytime from the dashboard.'}
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8125rem', color: '#a1a1aa', lineHeight: 1.85 }}>
                {effectivePlan === 'scale' ? (
                  <>
                    <li>Up to 5 connected AWS accounts</li>
                    <li>Automated threat detection &amp; security events</li>
                    <li>Slack, email, and in-app notifications</li>
                    <li>API keys (<code>/api/v1/*</code>) &amp; signed webhooks</li>
                  </>
                ) : (
                  <>
                    <li>Up to 3 connected AWS accounts</li>
                    <li>On-demand security scans &amp; 0–100 score</li>
                    <li>Findings, severity details &amp; Terraform/CLI fixes</li>
                    <li>Upgrade to Scale anytime for automation &amp; APIs</li>
                  </>
                )}
              </ul>
            </div>
            <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.5rem' }}>
              <button type="button" style={s.btnSecondary} onClick={() => persistStep(3)}>
                <ArrowLeft size={14} /> Back
              </button>
              <button type="button" style={{ ...s.btnPrimary, flex: 1 }} onClick={handleFinish}>
                <span>Enter dashboard</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
