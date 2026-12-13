import React from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, ArrowRight, Lock, ShieldCheck, Zap, Building } from 'lucide-react';
import './PricingPage.css';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: '/mo',
    icon: Zap,
    tagline: '0-100 AWS Securiq Score in 3 minutes.',
    badge: null,
    isPopular: false,
    color: '#0284c7',
    features: [
      '1 AWS Account',
      '1 Manual Scan per Month',
      '0-100 Securiq Score Visible',
      'Top 3 Findings Unlocked',
      '1-Click Read-Only CloudFormation Setup',
    ],
  },
  {
    name: 'Seed',
    price: '$149',
    period: '/mo',
    icon: ShieldCheck,
    tagline: 'Pass enterprise vendor security reviews fast.',
    badge: 'MOST POPULAR',
    isPopular: true,
    color: '#7c3aed',
    features: [
      'Up to 3 AWS Accounts',
      'Daily Scheduled Scans',
      'All Seed Top 10 Terraform & CLI Fixes Unlocked',
      'Slack Alerts for New CRITICAL Regressions',
      'Unbranded 2-Page Buyer Security PDF',
    ],
  },
  {
    name: 'Scale',
    price: '$399',
    period: '/mo',
    icon: Building,
    tagline: 'Hosted trust page and 12-month audit evidence.',
    badge: 'FULL COMPLIANCE',
    isPopular: false,
    color: '#2563eb',
    features: [
      'Unlimited AWS Accounts',
      'Live Hosted Trust Page (trust.securiq.co)',
      'GitHub PR Auto-Fixes for Terraform',
      '12-Month Audit Evidence Export',
      'SOC 2 & CIS AWS v7.1.0 Control Mapping',
    ],
  },
];

export default function PricingPage({ onOpenModal, embedded = false }) {
  return (
    <div
      className="pricing-page-wrapper"
      id="pricing"
      style={embedded ? { minHeight: 'auto', paddingTop: '88px', paddingBottom: '88px' } : undefined}
    >
      <div className="pricing-page-container">
        
        {/* Main Hero Header */}
        <motion.div 
          className="pricing-page-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="pricing-page-title">AWS CSPM Pricing</h1>
          <p className="pricing-page-subtitle">
            SOC 2 &amp; CIS v7.1.0 readiness for seed startups without $10k+/yr contracts.
          </p>
        </motion.div>

        {/* 3 Tier Cards Grid (No Price Tags) */}
        <div className="pricing-cards-grid">
          {plans.map((plan, idx) => {
            const IconComp = plan.icon;

            return (
              <motion.div
                key={plan.name}
                className={`pricing-card-page ${plan.isPopular ? 'popular-card' : ''}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={MOTION_VIEWPORT}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: MOTION_EASE }}
              >
                <div className="card-top-icon" style={{ background: `${plan.color}12`, borderColor: `${plan.color}25` }}>
                  <IconComp size={24} color={plan.color} />
                </div>

                <h2 className="plan-title-page">{plan.name}</h2>
                <div className="plan-price-row">
                  <span className="plan-price-amount">{plan.price}</span>
                  <span className="plan-price-period">{plan.period}</span>
                </div>
                <p className="plan-tagline-page">{plan.tagline}</p>

                <div className="plan-divider-page" />

                <ul className="plan-features-page">
                  {plan.features.map((feat) => (
                    <li key={feat} className="feature-item-page">
                      <Check size={16} className="check-icon-page" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button type="button" className={`btn-plan-cta ${plan.isPopular ? 'btn-popular' : ''}`} onClick={onOpenModal}>
                  <span>Get Early Access</span>
                  <ArrowRight size={16} />
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Launch Announcement Footer */}
        <motion.div 
          className="pricing-announcement-box"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.5, ease: MOTION_EASE }}
        >
          <p className="announcement-text">
            <Lock size={16} className="lock-icon" />
            <span>Start free with 1 AWS account. Upgrade anytime as you scale.</span>
          </p>
        </motion.div>

        {!embedded && (
          <div style={{ width: '100%', maxWidth: '1040px', marginTop: '56px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: 0, textAlign: 'center' }}>
              Plan Comparison
            </h2>
            <div style={{ width: '100%', overflowX: 'auto', background: '#ffffff', border: '1px solid rgba(15, 23, 42, 0.08)', borderRadius: '16px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid rgba(15, 23, 42, 0.08)' }}>
                    <th style={{ padding: '14px 18px', color: '#475569' }}>Capability</th>
                    <th style={{ padding: '14px 18px', color: '#0f172a' }}>Free ($0/mo)</th>
                    <th style={{ padding: '14px 18px', color: '#0f172a' }}>Seed ($149/mo)</th>
                    <th style={{ padding: '14px 18px', color: '#0f172a' }}>Scale ($399/mo)</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['AWS Accounts', '1 account', 'Up to 3 accounts', 'Unlimited'],
                    ['Scan Cadence', '1 manual scan / month', 'Daily scheduled', 'Daily + on-demand'],
                    ['Securiq Score (0-100)', 'Included', 'Included', 'Included'],
                    ['Seed Top 10 Findings', 'Top 3 unlocked', 'All unlocked', 'All unlocked'],
                    ['Terraform HCL & CLI Fixes', 'Top 3 findings', 'All findings', 'All + GitHub PR auto-fixes'],
                    ['Slack CRITICAL Alerts', '—', 'Included', 'Included'],
                    ['2-Page Buyer Security PDF', '—', 'Unbranded PDF', 'Unbranded PDF'],
                    ['Hosted Trust Page & Audit Evidence', '—', '—', 'trust.securiq.co + 12-mo export'],
                  ].map((row) => (
                    <tr key={row[0]} style={{ borderBottom: '1px solid rgba(15, 23, 42, 0.06)' }}>
                      <td style={{ padding: '12px 18px', fontWeight: 600, color: '#0f172a' }}>{row[0]}</td>
                      <td style={{ padding: '12px 18px', color: '#475569' }}>{row[1]}</td>
                      <td style={{ padding: '12px 18px', color: '#475569' }}>{row[2]}</td>
                      <td style={{ padding: '12px 18px', color: '#475569' }}>{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
