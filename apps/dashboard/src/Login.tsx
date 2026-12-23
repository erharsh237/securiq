import { useRef, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { z } from 'zod';
import { Eye, EyeOff, Check, Circle } from 'lucide-react';
import { ThemeContext } from './App';
import { getSupabaseClient } from './api/client';
import useLoginThreeScene from './hooks/useLoginThreeScene';
import './Login.css';

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (pw: string) => pw.length >= 8 },
  { label: 'One uppercase letter (A–Z)', test: (pw: string) => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter (a–z)', test: (pw: string) => /[a-z]/.test(pw) },
  { label: 'One number (0–9)', test: (pw: string) => /[0-9]/.test(pw) },
  { label: 'One special character (!@#$...)', test: (pw: string) => /[^A-Za-z0-9]/.test(pw) },
];

const passwordPolicySchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

const emailSchema = z.string().trim().email('Invalid email address');

export default function Login({
  mode = 'login',
}: {
  mode?: 'login' | 'signup' | 'forgot' | 'reset';
}) {
  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const { theme } = useContext(ThemeContext);
  
  const [role, setRole] = useState('Founder / CEO');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [honeypot, setHoneypot] = useState(''); // Anti-bot field
  
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTimer, setLockoutTimer] = useState(0);

  useLoginThreeScene(canvasRef, theme);

  useEffect(() => {
    // Reveal animation
    gsap.fromTo(containerRef.current, 
      { y: 50, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 1.2, ease: 'power3.out' }
    );
    gsap.to(canvasRef.current, { opacity: 1, duration: 2, ease: "power2.inOut" });
  }, []);

  // Handle Lockout Timer
  useEffect(() => {
    let interval;
    if (isLocked && lockoutTimer > 0) {
      interval = setInterval(() => setLockoutTimer(prev => prev - 1), 1000);
    } else if (isLocked && lockoutTimer === 0) {
      setIsLocked(false);
      setFailedAttempts(0);
      setErrorMsg('');
    }
    return () => clearInterval(interval);
  }, [isLocked, lockoutTimer]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLocked) return;

    setErrorMsg('');
    setSuccessMsg('');

    // 2. Anti-Bot Honeypot check
    if (honeypot.length > 0) {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        setEmail('');
        setPassword('');
      }, 2000);
      return;
    }

    if (isForgot) {
      const emailCheck = emailSchema.safeParse(email);
      if (!emailCheck.success) {
        setErrorMsg(emailCheck.error.issues[0]?.message || 'Invalid email address');
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) {
        setErrorMsg('Supabase Auth is not configured in frontend/.env.');
        return;
      }
      setIsLoading(true);
      supabase.auth
        .resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        })
        .then(({ error }) => {
          setIsLoading(false);
          if (error) {
            setErrorMsg(error.message);
            return;
          }
          setSuccessMsg('Password reset link sent. Check your email inbox.');
        })
        .catch(() => {
          setErrorMsg('Unable to send reset email right now.');
          setIsLoading(false);
        });
      return;
    }

    if (isReset) {
      const pwCheck = passwordPolicySchema.safeParse(password);
      if (!pwCheck.success) {
        setErrorMsg(pwCheck.error.issues[0]?.message || 'Password does not meet policy.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      const supabase = getSupabaseClient();
      if (!supabase) {
        setErrorMsg('Supabase Auth is not configured in frontend/.env.');
        return;
      }
      setIsLoading(true);
      supabase.auth
        .updateUser({ password })
        .then(({ error }) => {
          setIsLoading(false);
          if (error) {
            setErrorMsg(error.message);
            return;
          }
          setSuccessMsg('Password updated successfully. Redirecting...');
          window.setTimeout(() => navigate('/login'), 1200);
        })
        .catch(() => {
          setErrorMsg('Unable to update password. Please request a new reset link.');
          setIsLoading(false);
        });
      return;
    }

    // 3. Zod Payload Validation for Login / Signup
    const emailCheck = emailSchema.safeParse(email);
    if (!emailCheck.success) {
      setErrorMsg(emailCheck.error.issues[0]?.message || 'Invalid email address');
      return;
    }
    const pwCheck = passwordPolicySchema.safeParse(password);
    if (!pwCheck.success) {
      setErrorMsg(pwCheck.error.issues[0]?.message || 'Password does not meet policy');
      return;
    }

    if (isSignup) {
      if (!firstName.trim() || !lastName.trim()) {
        setErrorMsg('Please enter your first and last name.');
        return;
      }
      if (username.trim().length < 2) {
        setErrorMsg('Please enter a username.');
        return;
      }
      if (!agreedTerms) {
        setErrorMsg('Please agree to the Terms and Conditions.');
        return;
      }
    }

    setIsLoading(true);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMsg('Supabase Auth is not configured in frontend/.env.');
      setIsLoading(false);
      return;
    }

    if (isSignup) {
      supabase.auth
        .signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              role,
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              username: username.trim(),
              full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
              plan_intent: 'free',
              must_change_password: false,
            },
            emailRedirectTo: `${window.location.origin}/onboarding`,
          },
        })
        .then(({ data, error }) => {
          if (error) {
            setErrorMsg(error.message);
            setIsLoading(false);
            return;
          }
          if (data.session) {
            navigate('/onboarding');
          } else {
            setErrorMsg('Check your email to confirm your account, then sign in.');
            setIsLoading(false);
          }
        })
        .catch(() => {
          setErrorMsg('Unable to create account. Please try again.');
          setIsLoading(false);
        });
      return;
    }

    supabase.auth
      .signInWithPassword({ email: email.trim(), password })
      .then(({ data, error }) => {
        if (error || !data?.user) {
          const newAttempts = failedAttempts + 1;
          setFailedAttempts(newAttempts);
          if (newAttempts >= 3) {
            setIsLocked(true);
            setLockoutTimer(30);
            setErrorMsg('Too many failed attempts. Account temporarily locked.');
          } else {
            setErrorMsg(error?.message || 'Invalid credentials. Please try again.');
          }
          setIsLoading(false);
          return;
        }

        if (data.user.user_metadata?.must_change_password) {
          navigate('/onboarding');
        } else {
          const rawReturnTo = new URLSearchParams(window.location.search).get('returnTo') || '';
          const isSafeInternal =
            rawReturnTo.startsWith('/') &&
            !rawReturnTo.startsWith('//') &&
            !rawReturnTo.includes('\\') &&
            !rawReturnTo.includes('://') &&
            rawReturnTo !== '/login' &&
            rawReturnTo !== '/signup';
          navigate(isSafeInternal ? rawReturnTo : '/dashboard');
        }
      })
      .catch(() => {
        setErrorMsg('Unable to sign in right now. Please try again.');
        setIsLoading(false);
      });
  };

  return (
    <div className="login-wrapper">
      <canvas ref={canvasRef} className="login-canvas" style={{ opacity: 0 }} />
      
      <div className="login-overlay">
        <a href={import.meta.env.VITE_MARKETING_URL || (import.meta.env.DEV ? 'http://localhost:6001' : 'https://securiq.co')} className="login-back">← Back to Securiq</a>
        
        <div className={`login-container ${isSignup ? 'login-container--signup' : ''}`} ref={containerRef}>
          <div className="login-header">
            <svg width="0" height="0" style={{ position: 'absolute' }}>
              <filter id="logo-filter-dark-login" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="
                  1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  1 1 1 0 0
                " />
              </filter>
              <filter id="logo-filter-light-login" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="
                  1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  1 1 1 0 0
                " result="nobg" />
                <feComponentTransfer in="nobg" result="inverted">
                  <feFuncR type="linear" slope="-1" intercept="1" />
                  <feFuncG type="linear" slope="-1" intercept="1" />
                  <feFuncB type="linear" slope="-1" intercept="1" />
                </feComponentTransfer>
                <feColorMatrix type="hueRotate" values="180" in="inverted" />
              </filter>
            </svg>
            <img 
              src="/logo.png" 
              alt="SECURIQ" 
              height={isSignup ? 36 : 48}
              style={{ 
                margin: isSignup ? '0 auto 0.75rem' : '0 auto 1.25rem', 
                display: 'block',
                filter: theme === 'dark' ? 'invert(1) hue-rotate(180deg) brightness(1.08)' : 'none' 
              }} 
            />
            {false && !isForgot && !isReset && (
              <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isSignup}
                  className={`auth-tab ${!isSignup ? 'active' : ''}`}
                  onClick={() => navigate('/login')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSignup}
                  className={`auth-tab ${isSignup ? 'active' : ''}`}
                  onClick={() => navigate('/signup')}
                >
                  Sign Up
                </button>
              </div>
            )}
            <h2>
              {isSignup
                ? 'Create your free account'
                : isForgot
                  ? 'Reset your password'
                  : isReset
                    ? 'Set a new password'
                    : 'Access your dashboard'}
            </h2>
            <p>
              {isSignup
                ? 'Start with 1 AWS account and your 0–100 Securiq Score'
                : isForgot
                  ? 'Enter your work email and we will send a password reset link'
                  : isReset
                    ? 'Choose a strong password that satisfies the Securiq password policy'
                    : 'Sign in to view your security posture'}
            </p>
          </div>

          <form className={`login-form ${isSignup ? 'signup-form' : ''}`} onSubmit={handleSubmit}>
            {/* Honeypot field - visually hidden, inaccessible to screen readers */}
            <input 
              type="text" 
              name="company_website" 
              className="honeypot" 
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              aria-hidden="true" 
              autoComplete="off"
            />

            {isSignup && (
              <>
                <div className="input-group">
                  <label htmlFor="role">Role</label>
                  <select
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={isLoading || isLocked}
                  >
                    <option value="Founder / CEO">Founder / CEO</option>
                    <option value="CTO / VP Engineering">CTO / VP Engineering</option>
                    <option value="Software / DevOps Engineer">Software / DevOps Engineer</option>
                    <option value="Security Engineer">Security Engineer</option>
                    <option value="Product Designer">Product Designer</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="input-row-2">
                  <div className="input-group">
                    <label htmlFor="firstName">First name</label>
                    <input
                      type="text"
                      id="firstName"
                      placeholder="Jane"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={isLoading || isLocked}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="lastName">Last name</label>
                    <input
                      type="text"
                      id="lastName"
                      placeholder="Smith"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={isLoading || isLocked}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label htmlFor="username">Username</label>
                  <input
                    type="text"
                    id="username"
                    placeholder="janesmith"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={isLoading || isLocked}
                    required
                  />
                </div>
              </>
            )}

            {!isReset && (
              <div className="input-group">
                <label htmlFor="email">{isSignup ? 'Email address' : 'Work Email'}</label>
                <input 
                  type="email" 
                  id="email" 
                  placeholder="engineer@company.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading || isLocked}
                  required
                />
              </div>
            )}
            
            {!isForgot && (
              <div className="input-group relative-group">
                <label htmlFor="password">{isReset ? 'New Password' : 'Password'}</label>
                <div className="password-wrapper">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    id="password" 
                    placeholder="••••••••" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading || isLocked}
                    required
                  />
                  <button 
                    type="button" 
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={isLoading || isLocked}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            {isReset && (
              <div className="input-group">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="confirm-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>
            )}

            {(isSignup || isForgot || isReset) && (
              <div className="password-policy-box" aria-label="Password policy requirements">
                <div className="password-policy-title">Password policy</div>
                <ul className="password-policy-list">
                  {PASSWORD_RULES.map((rule) => {
                    const met = !isForgot && rule.test(password);
                    return (
                      <li key={rule.label} className={met ? 'met' : ''}>
                        {met ? <Check size={12} /> : <Circle size={10} />}
                        <span>{rule.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {isSignup ? (
              <div className="form-actions">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    disabled={isLoading}
                  />
                  <span>
                    I agree to the{' '}
                    <a
                      href={`${(import.meta.env.VITE_MARKETING_URL || (import.meta.env.DEV ? 'http://localhost:6001' : 'https://securiq.co')).replace(/\/$/, '')}/terms`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="forgot-password"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Terms and Conditions
                    </a>
                  </span>
                </label>
              </div>
            ) : isForgot || isReset ? (
              <div className="form-actions">
                <a
                  href="/login"
                  className="forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/login');
                  }}
                >
                  ← Back to Sign In
                </a>
              </div>
            ) : (
              <div className="form-actions">
                <label className="remember-me">
                  <input type="checkbox" disabled={isLoading || isLocked} /> Remember me
                </label>
                <a
                  href="/forgot-password"
                  className="forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/forgot-password');
                  }}
                >
                  Forgot password?
                </a>
              </div>
            )}

            {errorMsg && (
              <div className="error-alert" role="alert" aria-live="assertive">
                {errorMsg}
                {isLocked && <span> ({lockoutTimer}s)</span>}
              </div>
            )}

            {successMsg && (
              <div className="success-alert" role="status">
                {successMsg}
              </div>
            )}

            <button 
              type="submit" 
              className="login-btn" 
              disabled={isLoading || isLocked} 
              style={{ opacity: (isLoading || isLocked) ? 0.7 : 1 }}
            >
              {isLocked
                ? `Locked (${lockoutTimer}s)`
                : isLoading
                  ? isSignup
                    ? 'Creating account...'
                    : isForgot
                      ? 'Sending reset link...'
                      : isReset
                        ? 'Updating password...'
                        : 'Authenticating...'
                  : isSignup
                    ? 'Create Free Account'
                    : isForgot
                      ? 'Send Reset Link'
                      : isReset
                        ? 'Update Password'
                        : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
