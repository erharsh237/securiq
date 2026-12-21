import React, { useEffect, useState } from 'react';
import { isTestingMode } from '../lib/testingMode';
import { X, CheckCircle2 } from 'lucide-react';
import './EarlyAccessModal.css';

export default function EarlyAccessModal({ isOpen, onClose, initialPlan = '' }) {
  const [email, setEmail] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(initialPlan || 'seed');
  const [emailError, setEmailError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedPlan(initialPlan || 'seed');
    }
  }, [isOpen, initialPlan]);

  if (!isOpen || isTestingMode()) return null;

  const validateEmail = (value) => {
    setEmail(value);
    if (!value) {
      setEmailError('');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      setEmailError('Please enter a valid email address.');
      return false;
    }

    setEmailError('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const form = e.target;
    const data = new FormData(form);
    const apiBase = (
      import.meta.env.VITE_API_URL ||
      import.meta.env.VITE_API_BASE_URL ||
      (import.meta.env.DEV ? 'http://localhost:6002' : 'https://api.securiq.co')
    ).replace(/\/+$/, '');

    const payload = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      company: String(data.get('company') || '').trim(),
      companySize: String(data.get('companySize') || '').trim(),
      requestedPlan: String(data.get('requestedPlan') || selectedPlan || 'seed').trim(),
      toolsUsed: String(data.get('toolsUsed') || '').trim(),
      headache: String(data.get('headache') || '').trim(),
      consent: data.get('consent') === 'on',
      marketing_opt_in: data.get('marketing_opt_in') === 'on',
    };

    try {
      let savedToBackend = false;
      try {
        const apiRes = await fetch(`${apiBase}/api/early-access`, {
          method: 'POST',
          body: JSON.stringify(payload),
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });
        savedToBackend = apiRes.ok;
      } catch (_) {
        savedToBackend = false;
      }

      if (savedToBackend) {
        // Non-blocking mirror to Formspree for email notifications
        fetch('https://formspree.io/f/mnpvdvda', {
          method: 'POST',
          body: data,
          headers: { 'Accept': 'application/json' }
        }).catch(() => {});
        setIsSubmitted(true);
        form.reset();
        setEmail('');
        return;
      }

      // Fallback directly to Formspree so early access forms never break on Vercel preview/prod
      const response = await fetch('https://formspree.io/f/mnpvdvda', {
        method: 'POST',
        body: data,
        headers: {
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        setIsSubmitted(true);
        form.reset();
        setEmail('');
      } else {
        const errorData = await response.json().catch(() => ({}));
        setErrorMessage(errorData?.errors?.[0]?.message || 'Something went wrong. Please try again.');
      }
    } catch (err) {
      setErrorMessage('Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSubmitted(false);
    setErrorMessage('');
    setEmailError('');
    setEmail('');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-glass-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="early-access-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close-btn" onClick={handleClose} aria-label="Close modal">
          <X size={20} />
        </button>

        {isSubmitted ? (
          <div className="modal-success-state">
            <CheckCircle2 size={56} color="#10b981" />
            <h2 className="success-title">You're on the list!</h2>
            <p className="success-subtitle">
              Thank you for applying for Securiq early access. We'll be in touch with your invite shortly.
            </p>
            <button aria-label="Close" className="btn-solid-dark" onClick={handleClose}>
              Done
            </button>
          </div>
        ) : (
          <div className="modal-body">
            <div className="modal-header">
              <h2 id="early-access-modal-title" className="modal-title">Be first in when we open access.</h2>
              <p className="modal-subtitle">
                We're onboarding a small group of early teams before general availability, and shaping v1 around what they tell us.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="name">Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    placeholder="Jane Smith"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => validateEmail(e.target.value)}
                    required
                    placeholder="you@company.com"
                    className={emailError ? 'input-error' : ''}
                  />
                  {emailError && <span className="field-error-text">{emailError}</span>}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="company">Company Name *</label>
                  <input
                    type="text"
                    id="company"
                    name="company"
                    required
                    placeholder="Acme Corp"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="companySize">Company size *</label>
                  <select id="companySize" name="companySize" required defaultValue="">
                    <option value="" disabled>Select...</option>
                    <option value="1-10">1 - 10 employees</option>
                    <option value="11-50">11 - 50 employees</option>
                    <option value="51-200">51 - 200 employees</option>
                    <option value="201-500">201 - 500 employees</option>
                    <option value="500+">500+ employees</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="requestedPlan">Plan *</label>
                  <select
                    id="requestedPlan"
                    name="requestedPlan"
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                    required
                  >
                    <option value="free">Free ($0/mo)</option>
                    <option value="seed">Seed ($149/mo)</option>
                    <option value="scale">Scale ($399/mo)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="toolsUsed">What do you use today? *</label>
                  <select id="toolsUsed" name="toolsUsed" required defaultValue="">
                    <option value="" disabled>Select...</option>
                    <option value="Terraform">Terraform</option>
                    <option value="AWS Native Tools">AWS Native Tools</option>
                    <option value="Cloud Custodian / CSPM">Cloud Custodian / CSPM</option>
                    <option value="Manual Audits">Manual Audits</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="headache">
                  Biggest cloud security headache right now? <span className="label-optional">(optional)</span>
                </label>
                <textarea
                  id="headache"
                  name="headache"
                  rows={2}
                  placeholder="e.g. we have no idea what's public in our S3 buckets"
                />
              </div>

              <div className="form-group-checkbox">
                <input
                  type="checkbox"
                  id="consent"
                  name="consent"
                  required
                />
                <label htmlFor="consent">
                  I agree to be contacted regarding this early access request per the{' '}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="privacy-link">
                    Privacy Policy
                  </a>.
                </label>
              </div>

              <div className="form-group-checkbox">
                <input
                  type="checkbox"
                  id="marketing-opt-in"
                  name="marketing_opt_in"
                />
                <label htmlFor="marketing-opt-in">
                  Optional: Send me Securiq product updates and security advisories.
                </label>
              </div>

              {errorMessage && <div className="form-error-msg">{errorMessage}</div>}

              <button aria-label="Submit form" type="submit" className="btn-modal-submit" disabled={isSubmitting || !!emailError}>
                {isSubmitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
