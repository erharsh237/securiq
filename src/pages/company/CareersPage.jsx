import React, { useState } from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import PageShell from '../../components/PageShell';

export default function CareersPage({ onNavigate }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter your name and a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('name', name);
      data.append('email', email);
      data.append('subject', 'Careers General Interest');
      data.append('message', note || 'Interested in future roles at Securiq.');

      const res = await fetch('https://formspree.io/f/xljnbnbb', {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        setSubmitted(true);
        setName('');
        setEmail('');
        setNote('');
      } else {
        setErrorMsg('Something went wrong. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell
      title="Careers at Securiq"
      subtitle="We are a lean engineering team building practical AWS security and pre-audit compliance tooling for seed-stage startups."
      secondaryCtaLabel="Meet the Team"
      onSecondaryCta={() => onNavigate('company-team')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <h2 className="ps-card-title">How We Work</h2>
          <p className="ps-card-text">
            We value direct communication, high-signal engineering over busywork, and shipping practical security tools that founders and CTOs can set up in minutes.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">Current Openings</h2>
          <p className="ps-card-text">
            There are currently <strong>no open positions</strong> at Securiq. We do not list placeholder roles. If you&apos;d like to introduce yourself for future engineering or security roles, leave your note below.
          </p>
        </div>
      </div>

      <div className="ps-card" style={{ maxWidth: '640px' }}>
        {submitted ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <CheckCircle2 size={34} color="#10b981" />
            <h2 className="ps-card-title">Introduction received</h2>
            <p className="ps-card-text">Thank you for sharing your details. We&apos;ll keep your note on file for future openings.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 className="ps-card-title">Future Role Interest</h2>
            <div>
              <label htmlFor="career-name" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                Name *
              </label>
              <input
                id="career-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
              />
            </div>
            <div>
              <label htmlFor="career-email" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                Email *
              </label>
              <input
                id="career-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
              />
            </div>
            <div>
              <label htmlFor="career-note" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                Background / Links
              </label>
              <textarea
                id="career-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="GitHub, LinkedIn, or a brief note on what you build..."
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.14)', fontSize: '0.9rem' }}
              />
            </div>
            {errorMsg && <p style={{ margin: 0, fontSize: '0.85rem', color: '#dc2626' }}>{errorMsg}</p>}
            <div>
              <button type="submit" disabled={submitting} className="page-shell-btn-primary">
                <span>{submitting ? 'Submitting...' : 'Submit Interest'}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </form>
        )}
      </div>
    </PageShell>
  );
}
