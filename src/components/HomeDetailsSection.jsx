import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Lock, Users, Award, ChevronDown } from 'lucide-react';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';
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
    answer: 'Securiq is an automated AWS Cloud Security Posture Management (CSPM) and pre-audit compliance scoring platform built for seed-stage SaaS startups (2–25 employees) preparing for enterprise vendor security reviews.',
  },
  {
    question: 'Who should use Securiq?',
    answer: 'Securiq is built for seed-stage SaaS founders, startup CTOs, and small engineering teams without dedicated security engineers who need to close critical AWS gaps before enterprise sales.',
  },
  {
    question: 'How does Securiq connect to AWS?',
    answer: 'You deploy a 1-click AWS CloudFormation stack that creates a read-only IAM role trusting Securiq with a unique, server-generated ExternalId and AWS-managed SecurityAudit and ViewOnlyAccess policies.',
  },
  {
    question: 'Does Securiq require AWS access keys?',
    answer: 'No. Securiq never collects static IAM access keys. Scan workers use AWS STS AssumeRole with temporary 900-second credentials held in memory only.',
  },
  {
    question: 'Can Securiq modify my AWS resources?',
    answer: 'No. The IAM role uses read-only SecurityAudit and ViewOnlyAccess policies. Securiq provides Terraform HCL and AWS CLI remediation snippets for your team to review and apply—it does not mutate your AWS infrastructure.',
  },
  {
    question: 'Which AWS security checks are supported?',
    answer: 'Securiq v1.0 evaluates the Seed Top 10 checks across IAM (IAM-01 to IAM-03), S3 (S3-01 to S3-02), EC2 (EC2-01 to EC2-02), RDS (RDS-01 to RDS-02), and CloudTrail logging (LOG-01) across enabled regions.',
  },
  {
    question: 'What is the Securiq Score?',
    answer: 'The Securiq Score is a 0–100 indicator of your AWS security posture based on passing and failing Seed Top 10 controls, prioritizing Critical blockers. It updates when scans or Verify Fix re-scans complete, and is an indicator rather than a formal audit certification.',
  },
  {
    question: 'Does Securiq provide SOC 2 certification?',
    answer: 'No. Securiq helps organizations identify AWS security gaps and prepare for security reviews by mapping findings to SOC 2 Trust Services Criteria. Formal SOC 2 certification requires an independent CPA audit.',
  },
  {
    question: 'What is the CIS AWS Foundations Benchmark?',
    answer: 'The CIS AWS Foundations Benchmark is an industry-standard security configuration baseline for AWS. Securiq aligns its checks with CIS AWS Foundations Benchmark v7.1.0.',
  },
  {
    question: 'How does automated remediation work?',
    answer: 'For each failing finding, Securiq generates copy-paste Terraform HCL and AWS CLI snippets interpolated with your affected resource ARNs. After your team applies the fix, a 1-click Verify Fix re-scan checks that single resource.',
  },
  {
    question: 'Can I connect multiple AWS accounts?',
    answer: 'Yes, depending on your plan: Free supports 1 AWS account, Seed supports up to 3 AWS accounts, and Scale supports unlimited AWS accounts.',
  },
  {
    question: 'How frequently are scans performed?',
    answer: 'Free includes 1 manual scan per month. Seed and Scale include daily scheduled scans, plus on-demand re-scans and targeted Verify Fix checks.',
  },
  {
    question: 'Can I share my security report with enterprise customers?',
    answer: 'Seed includes an unbranded 2-page Buyer Security Summary PDF export. Scale adds a live shareable Trust Page (trust.securiq.co) and 12-month audit evidence export.',
  },
  {
    question: 'What happens when I disconnect AWS?',
    answer: 'Deleting the CloudFormation stack or IAM role in your AWS Console immediately revokes Securiq access. Stored workspace configuration and scan data can be deleted per our Data Retention & Deletion Policy.',
  },
  {
    question: 'What happens when I downgrade my subscription?',
    answer: 'You retain access to paid features through the end of your current billing period. Afterward, plan limits revert to the Free tier (1 AWS account, 1 manual scan per month, top 3 findings unlocked).',
  },
];

export default function HomeDetailsSection({ onOpenModal, onNavigate }) {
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
                Built for seed-stage SaaS founders, startup CTOs, and 2–25 person engineering teams without dedicated security staff who need to pass enterprise buyer reviews quickly.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><Award size={20} /></div>
              <h3>Securiq Security Score (0–100)</h3>
              <p>
                A 0–100 posture indicator updated on each scan or Verify Fix check, highlighting Critical blockers first. It measures AWS baseline posture—it is not a formal certification or audit guarantee.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><Lock size={20} /></div>
              <h3>Read-Only Architecture</h3>
              <p>
                Connects via 1-click CloudFormation using AWS STS AssumeRole, a server-locked ExternalId, temporary 900s credentials, and read-only SecurityAudit + ViewOnlyAccess policies. Revoke anytime by deleting the stack.
              </p>
            </div>

            <div className="home-pillar-card">
              <div className="home-pillar-icon"><ShieldCheck size={20} /></div>
              <h3>Compliance Alignment</h3>
              <p>
                Maps findings to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0. Securiq helps organizations identify AWS security gaps and prepare for security reviews; it does not provide SOC 2 certification or guarantee compliance.
              </p>
            </div>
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
              Clear answers about read-only AWS access, Seed Top 10 checks, remediation guidance, and plans.
            </p>
          </div>

          <div className="home-faq-list">
            {HOME_FAQS.map((item) => (
              <details key={item.question} className="home-faq-item">
                <summary className="home-faq-question">
                  <span>{item.question}</span>
                  <ChevronDown size={16} className="home-faq-chevron" aria-hidden="true" />
                </summary>
                <p className="home-faq-answer">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="home-final-cta-section" aria-labelledby="final-cta-heading">
        <div className="home-final-cta-box">
          <h2 id="final-cta-heading" className="home-final-cta-title">
            Pass Your Next Security Review With Confidence.
          </h2>
          <p className="home-final-cta-sub">
            Get visibility into your AWS security posture, resolve critical gaps, and give enterprise buyers the evidence they need.
          </p>
          <div className="home-final-cta-actions">
            <button type="button" className="home-final-cta-btn" onClick={onOpenModal}>
              <span>Start Free</span>
              <ArrowRight size={16} />
            </button>
            {onNavigate && (
              <a
                href="/resources/documentation"
                className="home-final-cta-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('resources-documentation');
                }}
              >
                Read Documentation
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
