import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Lock, Users, Award, ChevronDown } from 'lucide-react';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';
import { isTestingMode } from '../lib/testingMode';
import './HomeDetailsSection.css';

export const SEED_TOP_10_CHECKS = [
  { id: 'IAM-01', domain: 'IAM', title: 'Root Account Security', detail: 'Root account MFA enabled and no active root access keys.', severity: 'Critical', soc2: 'CC6.1' },
  { id: 'IAM-02', domain: 'IAM', title: 'Administrator Access Protection', detail: 'No IAM users with AdministratorAccess without MFA.', severity: 'Critical', soc2: 'CC6.1' },
  { id: 'IAM-03', domain: 'IAM', title: 'Unused Access Keys', detail: 'Identify unused IAM access keys older than 90 days.', severity: 'High', soc2: 'CC6.2' },
  { id: 'S3-01', domain: 'S3', title: 'S3 Public Access Protection', detail: 'Account-level and bucket-level Block Public Access enabled.', severity: 'Critical', soc2: 'CC6.1' },
  { id: 'S3-02', domain: 'S3', title: 'S3 Encryption', detail: 'Default server-side encryption (SSE-S3 or AWS KMS) enabled.', severity: 'Medium', soc2: 'CC6.7' },
  { id: 'EC2-01', domain: 'EC2', title: 'Dangerous Security Group Rules', detail: 'No security groups open to 0.0.0.0/0 on SSH (22), RDP (3389), PostgreSQL (5432), or MySQL (3306).', severity: 'Critical', soc2: 'CC6.6' },
  { id: 'EC2-02', domain: 'EC2', title: 'EBS Encryption', detail: 'Default EBS encryption enabled per active AWS region.', severity: 'Medium', soc2: 'CC6.7' },
  { id: 'RDS-01', domain: 'RDS', title: 'Public Database Exposure', detail: 'RDS instances must not be PubliclyAccessible.', severity: 'Critical', soc2: 'CC6.6' },
  { id: 'RDS-02', domain: 'RDS', title: 'Database Protection', detail: 'Automated backups and encryption at rest enabled on RDS instances.', severity: 'High', soc2: 'A1.2' },
  { id: 'LOG-01', domain: 'LOG', title: 'CloudTrail Logging', detail: 'Multi-region CloudTrail logging active and delivering to S3.', severity: 'High', soc2: 'CC7.2' },
];

export const HOME_FAQS = [
  {
    question: 'What is Securiq?',
    answer: 'Securiq is building an autonomous cloud infrastructure security engineer—starting with AWS—that monitors cloud configurations, surfaces deterministic findings, provides resource-specific Terraform and AWS CLI fixes, and verifies remediation.',
  },
  {
    question: 'Is Securiq a CSPM platform?',
    answer: 'Securiq includes core AWS CSPM capabilities today (read-only scanning, Seed Top 10 checks, 0–100 posture scoring, and SOC 2 / CIS v7.1.0 mapping), while evolving toward continuous security engineering: contextual investigation, remediation guidance, and fix verification.',
  },
  {
    question: 'How does Securiq monitor AWS?',
    answer: 'Securiq runs manual or scheduled periodic reconciliation scans across enabled AWS regions using temporary STS credentials. Event-driven change ingestion (such as EventBridge) requires additional customer configuration and is on our roadmap.',
  },
  {
    question: 'Does Securiq require AWS administrator access?',
    answer: 'No. Securiq requests only AWS-managed SecurityAudit and ViewOnlyAccess read-only policies via a cross-account IAM role.',
  },
  {
    question: 'How does the AWS connection work?',
    answer: 'You deploy a 1-click AWS CloudFormation stack that creates a cross-account IAM role trusting Securiq with a unique, server-generated UUIDv4 sts:ExternalId.',
  },
  {
    question: 'Does Securiq store AWS credentials?',
    answer: 'No. Securiq never asks for or stores static IAM access keys. Workers assume your read-only role via AWS STS AssumeRole for 900 seconds in memory only.',
  },
  {
    question: 'What happens when a security issue is detected?',
    answer: 'Securiq records the affected resource, severity, and SOC 2 / CIS v7.1.0 control mapping, and generates resource-specific Terraform HCL and AWS CLI remediation instructions. Paid plans can also receive Slack alerts for new CRITICAL regressions.',
  },
  {
    question: 'Does Securiq automatically fix AWS issues?',
    answer: 'No. Securiq is read-only by default and does not mutate your AWS infrastructure. Reviewable GitHub Terraform pull requests are planned for the Scale tier.',
  },
  {
    question: 'How does remediation verification work?',
    answer: 'After your team applies a fix, click Verify Fix to run a fresh, targeted evaluation of that specific AWS resource. The finding is marked resolved only when the live configuration passes.',
  },
  {
    question: 'Does Securiq support Terraform?',
    answer: 'Yes. Every failing Seed Top 10 finding includes copy-paste Terraform HCL remediation snippets interpolated with your actual resource identifiers.',
  },
  {
    question: 'Does Securiq support GitHub?',
    answer: 'GitHub OAuth login is supported today. Automated GitHub Terraform PR generation for fixes is currently planned on our Scale tier roadmap.',
  },
  {
    question: 'Does Securiq support Azure and GCP?',
    answer: 'AWS is the initial supported cloud provider. Support for Microsoft Azure and Google Cloud Platform (GCP) is planned on our long-term roadmap.',
  },
  {
    question: 'Does Securiq replace a cloud security engineer?',
    answer: 'Securiq gives 2–50 person engineering teams continuous visibility, prioritized findings, and practical fix guidance without needing a full-time hire early on, though it does not replace every responsibility of a dedicated security engineer at larger scale.',
  },
  {
    question: 'Does Securiq help with SOC 2 preparation?',
    answer: 'Yes. Securiq maps AWS findings to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0 and exports buyer-ready evidence. Securiq does not provide formal SOC 2 certification.',
  },
  {
    question: 'How is customer infrastructure data handled?',
    answer: 'Customer workspaces are strictly tenant-isolated at the database and API layers. You can revoke AWS access immediately by deleting the CloudFormation stack, and request data deletion per our Data Retention & Deletion Policy.',
  },
  {
    question: 'What happens if monitoring stops working?',
    answer: 'If an IAM role is deleted or STS AssumeRole fails, Securiq surfaces the connection error in your workspace so your team can inspect or re-establish the read-only role.',
  },
  {
    question: 'What is included in the 7-day free trial?',
    answer: 'Both Seed ($149/mo) and Scale ($399/mo) include a 7-day free trial so you can connect AWS read-only and evaluate Securiq on your real infrastructure before paying.',
  },
  {
    question: 'How many AWS accounts can I connect?',
    answer: 'Seed supports up to 3 AWS accounts with manual on-demand assessments. Scale supports up to 5 AWS accounts with automated monitoring, notifications, API access, and webhooks.',
  },
  {
    question: 'Does Seed include automated scanning?',
    answer: 'No. Seed is built for manual security assessments: you initiate scans on demand, review findings and scores, and track assessment history. Automated threat detection, alerts, API keys, and webhooks are exclusive to Scale.',
  },
  {
    question: 'What notifications and integrations does Scale support?',
    answer: 'Scale includes Slack notifications, email security alerts, in-app security event notifications, SHA-256 hashed API key management, the Securiq REST API (/api/v1), and signed outgoing webhook event delivery.',
  },
  {
    question: 'What happens when my trial ends or I upgrade from Seed to Scale?',
    answer: 'When your 7-day trial ends, paid scanning and API access pause until you subscribe. Upgrading from Seed to Scale preserves all existing AWS accounts, findings, and scan history and immediately unlocks automated monitoring, notifications, API keys, and webhooks.',
  },
  {
    question: 'What is the difference between continuous monitoring and a manual scan?',
    answer: 'A manual scan runs on demand (available on both Seed and Scale). Automated monitoring on Scale adds scheduled reconciliation and security event generation to detect regressions and new risks.',
  },
];

const COMPARISON_ROWS = [
  { capability: 'Cloud asset discovery', manual: 'Periodic', rating: 'Varies', securiq: 'Continuous inventory' },
  { capability: 'Configuration monitoring', manual: 'Manual', rating: 'Varies', securiq: 'Event-driven (planned) + reconciliation' },
  { capability: 'Security findings', manual: 'Manual', rating: 'Score-oriented', securiq: 'Evidence-backed findings' },
  { capability: 'Risk investigation', manual: 'Manual', rating: 'Limited', securiq: 'Contextual investigation (roadmap)' },
  { capability: 'Remediation guidance', manual: 'Manual', rating: 'Often limited', securiq: 'Resource-specific Terraform & CLI' },
  { capability: 'Fix verification', manual: 'Manual', rating: 'Varies', securiq: 'Fresh configuration evaluation' },
  { capability: 'Regression monitoring', manual: 'Manual', rating: 'Varies', securiq: 'Scheduled alerts + continuous roadmap' },
];

const FAQ_TABS = [
  {
    id: 'plans',
    label: 'Plans & Trials',
    match: (q) => /trial|seed|scale|account|upgrade|notification/i.test(q),
  },
  {
    id: 'aws',
    label: 'AWS & Access',
    match: (q) => /aws|monitor|credential|administrator|connection|azure|gcp|data|stopping/i.test(q),
  },
  {
    id: 'security',
    label: 'Security & Fixes',
    match: (q) => /securiq|cspm|detected|fix|remediation|terraform|github|soc 2|replace/i.test(q),
  },
  {
    id: 'all',
    label: 'All',
    match: () => true,
  },
];

export default function HomeDetailsSection({ onOpenModal, onNavigate }) {
  const [faqTab, setFaqTab] = useState('plans');
  const [showAllFaqs, setShowAllFaqs] = useState(false);

  const activeTabDef = FAQ_TABS.find((t) => t.id === faqTab) || FAQ_TABS[0];
  const filteredFaqs = HOME_FAQS.filter((item) => activeTabDef.match(item.question));
  const visibleFaqs =
    faqTab === 'all' && !showAllFaqs ? filteredFaqs.slice(0, 6) : filteredFaqs.slice(0, faqTab === 'all' ? filteredFaqs.length : 8);

  return (
    <div className="home-details-wrapper">
      {/* Seed Top 10 AWS Security Checks */}
      <section className="home-details-section" id="seed-top-10" aria-labelledby="seed-top-10-heading">
        <div className="home-details-container">
          <motion.div
            className="home-details-header"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION_VIEWPORT}
            transition={{ duration: 0.5, ease: MOTION_EASE }}
          >
            <h2 id="seed-top-10-heading" className="home-details-title">
              The Seed Top 10 AWS Security Checks
            </h2>
            <p className="home-details-subtitle">
              Ten high-signal controls across IAM, S3, EC2, RDS, and CloudTrail mapped to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0.
            </p>
          </motion.div>

          <div className="seed-checks-grid">
            {SEED_TOP_10_CHECKS.map((check) => (
              <div key={check.id} className="seed-check-card">
                <div className="seed-check-top">
                  <span className="seed-check-id">{check.id}</span>
                  <span className={`seed-check-sev sev-${check.severity.toLowerCase()}`}>
                    {check.severity} · SOC 2 {check.soc2}
                  </span>
                </div>
                <h3 className="seed-check-title">{check.title}</h3>
                <p className="seed-check-desc">{check.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audience, Score, Architecture & Compliance Alignment */}
      <section className="home-details-section home-details-alt" aria-labelledby="home-pillars-heading">
        <div className="home-details-container">
          <div className="home-details-header">
            <h2 id="home-pillars-heading" className="home-details-title">
              Built for Early-Stage Security &amp; Compliance
            </h2>
            <p className="home-details-subtitle">
              Read-only AWS architecture, clear posture scoring, and control mapping without enterprise bloat.
            </p>
          </div>
          <div className="home-pillars-grid">
            <div className="home-pillar-card">
              <div className="home-pillar-icon"><Users size={20} /></div>
              <h3>Who Securiq Is Built For</h3>
              <p>
                Built for startup founders, CTOs, DevOps engineers, and 2–50 person SaaS teams operating on AWS without a full-time cloud security engineer.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><Award size={20} /></div>
              <h3>Securiq Security Score (0–100)</h3>
              <p>
                A 0–100 posture indicator updated on each scan or Verify Fix check, highlighting Critical blockers first. It measures AWS baseline posture—it is not a formal certification.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><Lock size={20} /></div>
              <h3>Security Starts With How Securiq Connects</h3>
              <p>
                Read-only AWS access via 1-click CloudFormation, STS AssumeRole (900s TTL), server-locked ExternalId, zero static keys, and strict tenant isolation.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><ShieldCheck size={20} /></div>
              <h3>Compliance Alignment</h3>
              <p>
                Maps findings to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0. Securiq helps prepare for security reviews; it does not grant SOC 2 certification.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Comparison */}
      <section className="home-details-section" id="comparison" aria-labelledby="comparison-heading">
        <div className="home-details-container">
          <div className="home-details-header">
            <h2 id="comparison-heading" className="home-details-title">
              How Securiq Compares
            </h2>
            <p className="home-details-subtitle">
              Moving beyond manual point-in-time reviews and score-only dashboards toward continuous security engineering.
            </p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100/80 dark:bg-white/[0.04] text-slate-900 dark:text-white">
                <tr>
                  <th className="p-4 font-semibold">Capability</th>
                  <th className="p-4 font-semibold">Manual security reviews</th>
                  <th className="p-4 font-semibold">Basic security rating</th>
                  <th className="p-4 font-semibold">Securiq vision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 dark:divide-white/10 text-slate-700 dark:text-slate-300">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.capability}>
                    <td className="p-4 font-medium text-slate-900 dark:text-white">{row.capability}</td>
                    <td className="p-4">{row.manual}</td>
                    <td className="p-4">{row.rating}</td>
                    <td className="p-4 font-medium text-slate-900 dark:text-white">{row.securiq}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="home-details-section" id="home-faq" aria-labelledby="home-faq-heading">
        <div className="home-details-container home-faq-container">
          <div className="home-details-header">
            <h2 id="home-faq-heading" className="home-details-title">
              Frequently Asked Questions
            </h2>
            <p className="home-details-subtitle">
              Quick answers by topic — pick a category below instead of scrolling a long list.
            </p>
          </div>

          <div className="home-faq-tabs" role="tablist" aria-label="FAQ categories">
            {FAQ_TABS.map((tab) => {
              const active = tab.id === faqTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFaqTab(tab.id);
                    setShowAllFaqs(false);
                  }}
                  className={`home-faq-tab ${active ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="home-faq-grid">
            {visibleFaqs.map((item) => (
              <details key={item.question} className="home-faq-item">
                <summary className="home-faq-question">
                  <span>{item.question}</span>
                  <ChevronDown size={16} className="home-faq-chevron" aria-hidden="true" />
                </summary>
                <p className="home-faq-answer">{item.answer}</p>
              </details>
            ))}
          </div>

          {faqTab === 'all' && filteredFaqs.length > 6 && (
            <div className="home-faq-more">
              <button
                type="button"
                className="home-faq-more-btn"
                onClick={() => setShowAllFaqs((prev) => !prev)}
              >
                {showAllFaqs ? 'Show fewer questions' : `Show all ${filteredFaqs.length} questions`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Scale API & Webhooks Integration Section */}
      <section className="home-details-section home-details-alt" id="api-integration" aria-labelledby="api-integration-heading">
        <div className="home-details-container">
          <div className="home-details-header">
            <h2 id="api-integration-heading" className="home-details-title">
              Your Security Data. Connected to Your Workflow.
            </h2>
            <p className="home-details-subtitle">
              Available on the Scale plan ($399/mo): generate API keys, query findings and AWS accounts via REST API, and subscribe to signed security event webhooks.
            </p>
          </div>
          <div className="seed-checks-grid">
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">GET /api/v1/findings</span></div>
              <h3 className="seed-check-title">Findings &amp; Score API</h3>
              <p className="seed-check-desc">Retrieve security findings, severity classifications, and your 0–100 Securiq Score with scoped, revocable API keys.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">GET /api/v1/accounts</span></div>
              <h3 className="seed-check-title">AWS Accounts &amp; Scans</h3>
              <p className="seed-check-desc">Inspect connected AWS accounts (up to 5 on Scale), monitoring status, scan runs, and security event history.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">POST webhooks</span></div>
              <h3 className="seed-check-title">Signed Event Webhooks</h3>
              <p className="seed-check-desc">Receive HMAC-SHA256 signed HTTPS events for finding.created, finding.resolved, scan.completed, and monitoring interruptions.</p>
            </div>
          </div>
        </div>
      </section>

      {/* MVP Differentiators Showcase */}
      <section className="home-details-section" aria-labelledby="mvp-edge-heading">
        <div className="home-details-container">
          <div className="home-details-header">
            <h2 id="mvp-edge-heading" className="home-details-title">
              Built to Close Security Reviews Faster.
            </h2>
            <p className="home-details-subtitle">
              Skip the 500 noisy alerts. Securiq gives small engineering teams a direct path from AWS risk to buyer-ready proof.
            </p>
          </div>
          <div className="seed-checks-grid">
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">01 · ANTI-NOISE</span></div>
              <h3 className="seed-check-title">Top 3 &ldquo;Fix These First&rdquo; Queue</h3>
              <p className="seed-check-desc">Ranked by real breach and enterprise buyer impact with plain-English explanations instead of overwhelming alert dumps.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">02 · PROOF LOOP</span></div>
              <h3 className="seed-check-title">Fix &rarr; Verify &rarr; Proof</h3>
              <p className="seed-check-desc">Copy deterministic Terraform HCL or AWS CLI fixes, trigger a targeted re-scan, and copy timestamped verification proof.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">03 · BUYER READY</span></div>
              <h3 className="seed-check-title">Shareable Trust Snapshot &amp; Email Blurb</h3>
              <p className="seed-check-desc">Share a live read-only control posture link (zero ARNs or raw findings leaked) with a one-click email summary for buyers.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">04 · EVIDENCE-BACKED</span></div>
              <h3 className="seed-check-title">Questionnaire Auto-Answer</h3>
              <p className="seed-check-desc">Paste buyer security questions to draft honest, evidence-backed answers directly from live AWS scans and copy them in one click.</p>
            </div>
            <div className="seed-check-card">
              <div className="seed-check-top"><span className="seed-check-id">05 · ZERO FRICTION</span></div>
              <h3 className="seed-check-title">Instant Website Audit</h3>
              <p className="seed-check-desc">Preview your security posture with a fast public website audit before deploying the read-only CloudFormation role.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="home-final-cta-section" aria-labelledby="final-cta-heading">
        <div className="home-final-cta-box">
          <h2 id="final-cta-heading" className="home-final-cta-title">
            Your cloud is always changing. Your security should keep up.
          </h2>
          <p className="home-final-cta-sub">
            Start monitoring your AWS infrastructure, understand your security risks, and give your engineering team a clearer path to fixing them.
          </p>
          <div className="home-final-cta-actions">
            <button type="button" className="home-final-cta-btn" onClick={onOpenModal}>
              <span>{isTestingMode() ? 'Start Securing Your Cloud' : 'Get early access'}</span>
              <ArrowRight size={16} />
            </button>
            {onNavigate && (
              <a
                href="/company/contact"
                className="home-final-cta-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('company-contact');
                }}
              >
                Talk to Our Team
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
