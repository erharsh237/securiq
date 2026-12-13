import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  HelpCircle,
  Plus,
  ChevronRight,
  Sparkles,
  Server,
  Key,
  Layers,
  ArrowRight,
  CreditCard,
} from 'lucide-react';
import './FaqPage.css';

const CATEGORIES = ['All', 'General', 'Platform', 'Cloud Security', 'Scanning', 'Compliance', 'Pricing', 'Support'];

const faqItems = [
  {
    id: 'safe-readonly',
    category: 'Cloud Security',
    question: 'Does Securiq ever modify my AWS environment?',
    icon: ShieldCheck,
    answer:
      "No. Securiq v1.0 is strictly read-only. Our 1-click CloudFormation template attaches only AWS-managed SecurityAudit and ViewOnlyAccess policies. You apply the generated Terraform HCL or AWS CLI fixes yourself and click 'Verify Fix' to confirm.",
  },
  {
    id: 'credentials',
    category: 'Cloud Security',
    question: 'Do you collect static IAM access keys?',
    icon: Key,
    answer:
      'Never. Securiq generates a unique server-side UUIDv4 ExternalId per organization and uses sts.assume_role with DurationSeconds=900 (15 minutes). Temporary credentials stay in memory only during the scan.',
  },
  {
    id: 'seed-top-10',
    category: 'Scanning',
    question: 'What are the "Seed Top 10" AWS checks?',
    icon: Server,
    answer:
      'They cover the 10 highest-impact controls for seed-stage SaaS teams: Root MFA & keys (IAM-01), Admin MFA (IAM-02), 90-day unused keys (IAM-03), S3 Block Public Access (S3-01) & encryption (S3-02), open Security Group ports 22/3389/5432/3306 (EC2-01), EBS encryption (EC2-02), RDS public access (RDS-01) & backups/encryption (RDS-02), and multi-region CloudTrail (LOG-01).',
  },
  {
    id: 'differentiation',
    category: 'General',
    question: 'How is Securiq different from Vanta or AWS Security Hub?',
    icon: Layers,
    answer:
      'Vanta costs $10k+/yr and focuses on heavy compliance workflows, while AWS Security Hub floods you with hundreds of noisy alerts on older CIS v5.0.0 rules. Securiq takes under 3 minutes to connect, scores against SOC 2 and CIS AWS v7.1.0, gives you copy-paste Terraform/CLI fixes, and starts at $0.',
  },
  {
    id: 'trust-report',
    category: 'Compliance',
    question: 'What do I get in the Buyer Security Summary PDF?',
    icon: Sparkles,
    answer:
      'You get an unbranded, 2-page executive Security Summary PDF showing your 0-100 Securiq Score, SOC 2 & CIS v7.1.0 control posture, and passing controls—plus a shareable live Trust Link (trust.securiq.co/[org-slug]) on Scale.',
  },
  {
    id: 'pricing-tiers',
    category: 'Pricing',
    question: 'How does pricing work?',
    icon: CreditCard,
    answer:
      'Free ($0/mo) includes 1 AWS account, 1 manual scan/month, your Securiq Score, and top 3 findings unlocked. Seed ($149/mo) unlocks up to 3 accounts, daily scans, all Terraform/CLI fixes, Slack alerts, and the 2-page PDF. Scale ($399/mo) adds unlimited accounts, a live hosted Trust Page, GitHub PR auto-fixes, and 12-month audit evidence.',
  },
  {
    id: 'verify-fix',
    category: 'Platform',
    question: 'How does Verify Fix work?',
    icon: ShieldCheck,
    answer:
      'After you apply a Terraform HCL or AWS CLI remediation snippet, click Verify Fix inside the Fix Drawer to re-scan that single AWS resource immediately and mark the finding PASS.',
  },
  {
    id: 'onboarding-support',
    category: 'Support',
    question: 'How do I get support or request onboarding?',
    icon: HelpCircle,
    answer:
      'Click Get Early Access to request priority onboarding, or use our Contact Us form to reach the Securiq team directly.',
  },
];

export default function FaqPage({ onOpenModal }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'All') return faqItems;
    return faqItems.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const safeIndex = activeFaqIndex < visibleItems.length ? activeFaqIndex : 0;
  const currentFaq = visibleItems[safeIndex] || faqItems[0];
  const IconComponent = currentFaq.icon;

  return (
    <div className="faq-page-wrapper">
      <div className="faq-page-container">
        <motion.div
          className="faq-page-header"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="faq-page-title">AWS CSPM &amp; SOC 2 FAQ</h1>
          <p className="faq-page-subtitle">
            Answers on read-only CloudFormation, Seed Top 10 checks, and buyer PDFs.
          </p>
        </motion.div>

        {/* Category Filter Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginBottom: '28px' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setActiveFaqIndex(0);
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid rgba(15, 23, 42, 0.12)',
                background: selectedCategory === cat ? '#0f172a' : '#ffffff',
                color: selectedCategory === cat ? '#ffffff' : '#475569',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="faq-split-layout">
          <div className="faq-questions-list">
            {visibleItems.map((item, idx) => {
              const isActive = safeIndex === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-expanded={isActive}
                  className={`faq-question-card ${isActive ? 'active-question' : ''}`}
                  onClick={() => setActiveFaqIndex(idx)}
                >
                  <span className="question-text">{item.question}</span>
                  <div className="question-icon-indicator">
                    {isActive ? <ChevronRight size={18} /> : <Plus size={18} />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="faq-answer-showcase">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentFaq.id}
                className="answer-card-box"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
              >
                <div className="answer-icon-badge">
                  <IconComponent size={24} color="#0f172a" />
                </div>

                <h2 className="answer-title">{currentFaq.question}</h2>
                <p className="answer-body">{currentFaq.answer}</p>

                <div className="answer-footer">
                  <button type="button" className="btn-faq-cta" onClick={onOpenModal}>
                    <span>Get Early Access</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
