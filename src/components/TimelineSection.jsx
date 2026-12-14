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
    id: 'connect',
    number: '01',
    title: 'Connect',
    tag: '1-CLICK CLOUDFORMATION',
    subtitle: 'Read-Only IAM Role in <3 Min',
    description: 'Deploy a 1-click CloudFormation IAM role (SecurityAudit + ViewOnlyAccess) with a server-locked ExternalId. Zero static keys—Securiq cannot modify your AWS resources.',
    snippetHeader: 'trust-policy.json',
    snippetCode: '"Condition": { "StringEquals": { "sts:ExternalId": "8f3c...a91b" } }',
    icon: Search,
    color: '#38bdf8',
  },
  {
    id: 'scan',
    number: '02',
    title: 'Scan',
    tag: 'SEED TOP 10 CHECKS',
    subtitle: 'Parallel Multi-Region Audit',
    description: 'Assumes your role for 900s in memory and scans enabled AWS regions for the Seed Top 10 IAM, S3, EC2, RDS, and CloudTrail checks.',
    snippetHeader: 'seed_top_10.log',
    snippetCode: 'FAIL [S3-01] Critical: Block Public Access disabled on prod-uploads-s3',
    icon: Brain,
    color: '#c084fc',
  },
  {
    id: 'score',
    number: '03',
    title: 'Score',
    tag: '0-100 SECURIQ SCORE',
    subtitle: 'SOC 2 & CIS v7.1.0 Mapping',
    description: 'Computes your 0-100 Securiq Score and groups findings into Critical Blockers, Compliance Gaps, and Passing Controls mapped to SOC 2 and CIS AWS v7.1.0.',
    snippetHeader: 'score.json',
    snippetCode: '{ "securiqScore": 72, "criticalBlockers": 2, "cisVersion": "7.1.0" }',
    icon: Shield,
    color: '#60a5fa',
  },
  {
    id: 'fix',
    number: '04',
    title: 'Fix',
    tag: 'TERRAFORM HCL & AWS CLI',
    subtitle: 'Resource-Specific Snippets',
    description: 'Open any finding for copy-paste Terraform HCL and AWS CLI fixes pre-filled with your exact resource ARNs.',
    snippetHeader: 'remediation.tf',
    snippetCode: 'resource "aws_s3_bucket_public_access_block" "prod_uploads" {\n  bucket              = "prod-uploads-s3"\n  block_public_acls   = true\n}',
    icon: Code2,
    color: '#facc15',
  },
  {
    id: 'verify',
    number: '05',
    title: 'Verify',
    tag: '1-CLICK VERIFY FIX',
    subtitle: 'Instant Single-Resource Re-Scan',
    description: 'Click Verify Fix to re-scan that single AWS resource, mark the check PASS, and update your score.',
    snippetHeader: 'verify_fix.log',
    snippetCode: 'PASS [S3-01] prod-uploads-s3 verified compliant. Score: 72 -> 86',
    icon: ShieldCheck,
    color: '#34d399',
  },
  {
    id: 'report',
    number: '06',
    title: 'Report',
    tag: 'BUYER TRUST SUMMARY',
    subtitle: '2-Page PDF & Live Trust Link',
    description: 'Export an unbranded 2-page Buyer Security Summary PDF (Seed) or share a live trust.securiq.co/[org-slug] Trust Link (Scale) with enterprise buyers.',
    snippetHeader: 'trust-report.url',
    snippetCode: 'READY: https://trust.securiq.co/acme-saas | buyer-summary.pdf',
    icon: FileCode,
    color: '#f43f5e',
  },
];

export default function TimelineSection() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section className="timeline-section" id="timeline">
      <div className="timeline-container">
        
        {/* Header & Problem Statement */}
        <motion.div 
          className="timeline-header"
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="timeline-main-title">How Securiq Works</h2>
          <p className="timeline-problem-text">
            SOC 2 and CIS AWS v7.1.0 posture scoring without Security Hub noise.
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
          
          {/* Left Column: Interactive Stepper Pipeline */}
          <motion.div
            className="pipeline-stepper"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT}
          >
            {steps.map((step, idx) => {
              const IconComponent = step.icon;
              const isActive = activeStep === idx;

              return (
                <motion.button
                  type="button"
                  key={step.id}
                  variants={staggerItemVariants}
                  className={`pipeline-step-item text-left w-full ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveStep(idx)}
                >
                  <div 
                    className="step-badge-indicator"
                    style={{ 
                      borderColor: isActive ? step.color : 'rgba(255,255,255,0.1)',
                      background: isActive ? `${step.color}1a` : '#0d1322'
                    }}
                  >
                    <IconComponent size={20} color={isActive ? step.color : '#475569'} />
                  </div>

                  <div className="step-text-wrapper">
                    <div className="step-meta">
                      <span className="step-number-tag" style={{ color: step.color }}>{step.number}</span>
                    </div>
                    <h3 className="step-title-name">{step.title}</h3>
                  </div>

                  {isActive && (
                    <motion.div 
                      layoutId="activePointer"
                      className="active-indicator-bar" 
                      style={{ background: step.color }}
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.div>

          {/* Right Column: Detailed Card Showcase */}
          <div className="pipeline-showcase-panel">
            <AnimatePresence mode="wait">
              {(() => {
                const current = steps[activeStep];
                const IconComp = current.icon;

                return (
                  <motion.div
                    key={current.id}
                    className="showcase-card-box"
                    initial={{ opacity: 0, scale: 0.96, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -15 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="showcase-card-header">
                      <div className="showcase-badge-icon" style={{ background: `${current.color}1a`, borderColor: `${current.color}40` }}>
                        <IconComp size={26} color={current.color} />
                      </div>
                      <div>
                        <span className="showcase-step-num" style={{ color: current.color }}>STEP {current.number} OF 06 · {current.subtitle}</span>
                        <h3 className="showcase-title">{current.title}</h3>
                      </div>
                    </div>

                    <p className="showcase-description">{current.description}</p>

                    {/* Interactive Code Terminal Snippet */}
                    <div className="showcase-terminal-box">
                      <div className="terminal-top">
                        <div className="terminal-dots">
                          <span className="dot dot-red" />
                          <span className="dot dot-yellow" />
                          <span className="dot dot-green" />
                        </div>
                        <span className="terminal-filename">{current.snippetHeader}</span>
                      </div>
                      <pre className="terminal-code">
                        <code>{current.snippetCode}</code>
                      </pre>
                    </div>

                    {/* Stepper Navigation */}
                    <div className="showcase-footer-nav">
                      <button
                        type="button"
                        disabled={activeStep === 0} 
                        onClick={() => setActiveStep(prev => Math.max(0, prev - 1))}
                        className="btn-step-nav"
                      >
                        Previous
                      </button>

                      <div className="step-dots-group">
                        {steps.map((s, i) => (
                          <button
                            key={s.id}
                            type="button"
                            aria-label={`Go to step ${s.number}: ${s.title}`}
                            className={`dot-indicator border-0 p-0 ${i === activeStep ? 'active' : ''}`}
                            style={{ background: i === activeStep ? current.color : 'rgba(255,255,255,0.15)' }}
                            onClick={() => setActiveStep(i)}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={activeStep === steps.length - 1} 
                        onClick={() => setActiveStep(prev => Math.min(steps.length - 1, prev + 1))}
                        className="btn-step-nav"
                      >
                        Next
                      </button>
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
