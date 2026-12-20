import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Brain, 
  Code2, 
  Zap, 
  ShieldCheck, 
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  Terminal,
  AlertCircle,
  FileCode,
  Shield
} from 'lucide-react';
import './TimelineSection.css';
import {
  diagramRevealVariants,
  staggerContainerVariants,
  staggerItemVariants,
  MOTION_VIEWPORT,
} from '../lib/motion';

const steps = [
  {
    id: 'observe',
    number: '01',
    title: 'Observe',
    tag: 'READ-ONLY AWS INTEGRATION',
    subtitle: 'Discover Assets & Configuration',
    description: 'Connect AWS via a 1-click read-only CloudFormation IAM role (SecurityAudit + ViewOnlyAccess) with a server-locked ExternalId. Securiq discovers supported resources across enabled regions.',
    snippetHeader: 'trust-policy.json',
    snippetCode: '"Condition": { "StringEquals": { "sts:ExternalId": "8f3c...a91b" } }',
    icon: Search,
    color: '#38bdf8',
  },
  {
    id: 'detect',
    number: '02',
    title: 'Detect',
    tag: 'DETERMINISTIC CHECKS (LIVE)',
    subtitle: 'Identify Misconfigurations & Exposures',
    description: 'Evaluate IAM, S3, EC2, RDS, and CloudTrail against deterministic security rules to surface public exposures, risky permissions, missing encryption, and logging gaps.',
    snippetHeader: 'seed_top_10.log',
    snippetCode: 'FAIL [S3-01] Critical: Block Public Access disabled on prod-uploads-s3',
    icon: Shield,
    color: '#c084fc',
  },
  {
    id: 'investigate',
    number: '03',
    title: 'Investigate',
    tag: 'CONTEXT & RELATIONSHIPS (ROADMAP)',
    subtitle: 'Understand Risk Context',
    description: 'Examine affected resources, severity, and compliance impact today—with contextual resource-relationship and attack-path investigation actively on our roadmap.',
    snippetHeader: 'investigation.json',
    snippetCode: '{ "resource": "prod-uploads-s3", "exposure": "PublicRead", "soc2": "CC6.1" }',
    icon: Brain,
    color: '#60a5fa',
  },
  {
    id: 'recommend',
    number: '04',
    title: 'Recommend',
    tag: 'PRIORITIZED GUIDANCE',
    subtitle: 'Technical & Business Context',
    description: 'Prioritize Critical Blockers and Compliance Gaps mapped to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0, plus exportable buyer evidence.',
    snippetHeader: 'priority.json',
    snippetCode: '{ "securiqScore": 72, "criticalBlockers": 2, "cisVersion": "7.1.0" }',
    icon: FileCode,
    color: '#f43f5e',
  },
  {
    id: 'remediate',
    number: '05',
    title: 'Remediate',
    tag: 'TERRAFORM HCL & AWS CLI',
    subtitle: 'Resource-Specific Fixes',
    description: 'Get copy-paste Terraform HCL and AWS CLI remediation commands pre-filled with your exact resource ARNs so your team can review and apply safely.',
    snippetHeader: 'remediation.tf',
    snippetCode: 'resource "aws_s3_bucket_public_access_block" "prod_uploads" {\n  bucket              = "prod-uploads-s3"\n  block_public_acls   = true\n}',
    icon: Code2,
    color: '#facc15',
  },
  {
    id: 'verify',
    number: '06',
    title: 'Verify',
    tag: '1-CLICK VERIFY FIX',
    subtitle: 'Fresh AWS Re-Evaluation',
    description: 'After applying a fix, trigger a targeted Verify Fix evaluation of the actual AWS resource. The finding resolves only when the security condition passes.',
    snippetHeader: 'verify_fix.log',
    snippetCode: 'PASS [S3-01] prod-uploads-s3 verified compliant. Score: 72 -> 86',
    icon: ShieldCheck,
    color: '#34d399',
  },
  {
    id: 'monitor',
    number: '07',
    title: 'Monitor',
    tag: 'RECONCILIATION & ALERTS',
    subtitle: 'Catch Regressions Early',
    description: 'Run periodic reconciliation and Slack CRITICAL regression alerts on paid plans, with optional EventBridge event-driven monitoring on our roadmap.',
    snippetHeader: 'monitor.log',
    snippetCode: 'DAILY RECONCILIATION: 0 new CRITICAL regressions across us-east-1',
    icon: RotateCcw,
    color: '#fb923c',
  },
];

export default function TimelineSection() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section className="timeline-section" id="timeline">
      <div className="timeline-container">
        
        {/* Clean Left-Aligned Engineering Header */}
        <motion.div
          className="timeline-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="timeline-eyebrow">SECURITY ENGINEERING LIFECYCLE</span>
          <h2 className="timeline-main-title">From cloud visibility to verified remediation.</h2>
          <p className="timeline-problem-text">
            Observe, detect, investigate, remediate, and verify fixes across your AWS infrastructure starting with read-only IAM.
          </p>
        </motion.div>

        {/* Redesigned Pipeline Grid & Interactive Showcase */}
        <motion.div
          className="pipeline-grid-layout"
          variants={diagramRevealVariants}
          custom={0.05}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          
          {/* Left Column: Minimal Step Index */}
          <motion.div
            className="pipeline-stepper"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT}
          >
            {steps.map((step, idx) => {
              const isActive = activeStep === idx;

              return (
                <motion.button
                  type="button"
                  key={step.id}
                  variants={staggerItemVariants}
                  className={`pipeline-step-item text-left w-full ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveStep(idx)}
                >
                  <span className="step-number-tag">{step.number}</span>
                  <div className="step-text-wrapper">
                    <h3 className="step-title-name">{step.title}</h3>
                    <span className="step-subtitle-tag">{step.subtitle}</span>
                  </div>
                  <ArrowRight size={15} className="step-arrow-icon" aria-hidden="true" />
                </motion.button>
              );
            })}
          </motion.div>

          {/* Right Column: Clean Technical Inspector */}
          <div className="pipeline-showcase-panel">
            <AnimatePresence mode="wait">
              {(() => {
                const current = steps[activeStep];

                return (
                  <motion.div
                    key={current.id}
                    className="showcase-card-box"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="showcase-top-bar">
                      <span className="showcase-step-num">
                        {current.number} / 0{steps.length} · {current.tag}
                      </span>
                      <div className="showcase-top-nav">
                        <button
                          type="button"
                          disabled={activeStep === 0}
                          onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
                          className="btn-step-nav"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={activeStep === steps.length - 1}
                          onClick={() => setActiveStep((prev) => Math.min(steps.length - 1, prev + 1))}
                          className="btn-step-nav"
                        >
                          Next
                        </button>
                      </div>
                    </div>

                    <div className="showcase-body">
                      <h3 className="showcase-title">{current.title}</h3>
                      <p className="showcase-description">{current.description}</p>

                      <div className="showcase-terminal-box">
                        <div className="terminal-top">
                          <span className="terminal-filename">{current.snippetHeader}</span>
                        </div>
                        <pre className="terminal-code">
                          <code>{current.snippetCode}</code>
                        </pre>
                      </div>
                    </div>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>

        </motion.div>

      </div>
    </section>
  );
}
