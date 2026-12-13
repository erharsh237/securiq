import React, { useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import PageShell from '../../components/PageShell';

export default function ContactCompanyPage({ onNavigate }) {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    company: '',
    subject: 'Product & Early Access',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    setFormState((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formState.name.trim() || !emailRegex.test(formState.email.trim()) || !formState.company.trim() || !formState.message.trim()) {
      setErrorMsg('Please complete all required fields with a valid business email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = new FormData();
      data.append('name', formState.name);
      data.append('email', formState.email);
      data.append('company', formState.company);
      data.append('subject', formState.subject);
      data.append('message', formState.message);

      const res = await fetch('https://formspree.io/f/xljnbnbb', {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        setIsSubmitted(true);
        setFormState({ name: '', email: '', company: '', subject: 'Product & Early Access', message: '' });
      } else {
        setErrorMsg('Unable to submit message. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageShell
      title="Contact Securiq"
      subtitle="Reach our team for early access onboarding, pricing questions, or enterprise vendor security review support."
    >
      <div className="ps-grid-2" style={{ alignItems: 'start' }}>
        <div className="ps-card">
          {isSubmitted ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 0' }}>
              <CheckCircle2 size={40} color="#10b981" />
              <h2 className="ps-card-title">Message sent</h2>
              <p className="ps-card-text">
                Thank you for reaching out. Our team will review your inquiry and follow up shortly.
              </p>
              <div>
                <button type="button" className="page-shell-btn-secondary" onClick={() => setIsSubmitted(false)}>
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label htmlFor="contact-name" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={handleChange}
                  placeholder="Alex Rivera"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label htmlFor="contact-email" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                  Business Email *
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  value={formState.email}
                  onChange={handleChange}
                  placeholder="alex@company.com"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label htmlFor="contact-company" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                  Company *
                </label>
                <input
                  id="contact-company"
                  name="company"
                  type="text"
                  required
                  value={formState.company}
                  onChange={handleChange}
                  placeholder="Acme SaaS Inc."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label htmlFor="contact-subject" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                  Subject
                </label>
                <select
                  id="contact-subject"
                  name="subject"
                  value={formState.subject}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem', background: '#ffffff' }}
                >
                  <option value="Product & Early Access">Product &amp; Early Access</option>
                  <option value="Seed or Scale Plan">Seed or Scale Plan</option>
                  <option value="Security & Compliance">Security &amp; Compliance</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  value={formState.message}
                  onChange={handleChange}
                  placeholder="Tell us about your AWS setup or security review timeline..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem', resize: 'vertical' }}
                />
              </div>

              {errorMsg && (
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#dc2626', fontWeight: 500 }}>{errorMsg}</p>
              )}

              <button type="submit" disabled={isSubmitting} className="page-shell-btn-primary">
                <span>{isSubmitting ? 'Sending...' : 'Send Message'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="ps-card">
            <div className="ps-card-icon"><Mail size={20} /></div>
            <h2 className="ps-card-title">Direct Product &amp; Sales Inquiries</h2>
            <p className="ps-card-text">
              Questions about connecting your AWS account via CloudFormation, Seed ($149/mo), or Scale ($399/mo)? Use the form and we&apos;ll respond directly.
            </p>
          </div>
          <div className="ps-card">
            <div className="ps-card-icon"><ShieldCheck size={20} /></div>
            <h2 className="ps-card-title">Security &amp; Responsible Disclosure</h2>
            <p className="ps-card-text">
              For vulnerability reports or Securiq architecture questions, review our Security &amp; Trust page.
            </p>
            <div>
              <button type="button" className="page-shell-btn-secondary" onClick={() => onNavigate('company-security')}>
                View Security &amp; Trust
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
