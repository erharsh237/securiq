import React from 'react';
import { motion } from 'framer-motion';
import { 
  Cloud, 
  Target, 
  Lock, 
  Code2, 
  ShieldCheck, 
  Activity,
  BrainCircuit,
  Cpu,
  Zap,
  Server
} from 'lucide-react';
import './WorkflowSection.css';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';

const enginePillars = [
  {
    id: 'continuous-monitoring',
    title: 'Know when your cloud security posture changes.',
    subtitle: 'Continuous Cloud Monitoring',
    description: 'Combines periodic reconciliation with optional event-driven configuration tracking (roadmap) across enabled AWS regions—with zero static keys.',
    icon: Activity,
    color: '#2563eb',
    gridClass: 'bento-span-2',
    badgeText: 'AWS MONITORING · 900S STS',
  },
  {
    id: 'intelligent-detection',
    title: 'Find the risks that matter.',
    subtitle: 'Deterministic Security Detection',
    description: 'Evaluates IAM, S3, EC2, RDS, and CloudTrail against the Seed Top 10 deterministic rules mapped to SOC 2 and CIS AWS v7.1.0.',
    icon: Target,
    color: '#7c3aed',
    gridClass: 'bento-span-1',
    badgeText: 'SEED TOP 10 (LIVE)',
  },
  {
    id: 'contextual-investigation',
    title: 'Understand why a finding matters.',
    subtitle: 'Contextual Investigation (Roadmap)',
    description: 'Connects affected resources, severity, and compliance impact today, with multi-resource attack-path correlation on our roadmap.',
    icon: BrainCircuit,
    color: '#059669',
    gridClass: 'bento-span-1',
    badgeText: 'INVESTIGATION ROADMAP',
  },
  {
    id: 'actionable-remediation',
    title: "Don't just find the problem. Know how to fix it.",
    subtitle: 'Actionable Remediation',
    description: 'Resource-specific Terraform HCL and AWS CLI commands with technical explanations so engineers fix issues without guesswork.',
    icon: Code2,
    color: '#0284c7',
    gridClass: 'bento-span-1',
    badgeText: 'TERRAFORM & AWS CLI',
  },
  {
    id: 'remediation-verification',
    title: "A suggested fix isn't a verified fix.",
    subtitle: 'Remediation Verification',
    description: 'Re-evaluates the actual AWS resource via 1-click Verify Fix. Findings close only when the live configuration passes.',
    icon: ShieldCheck,
    color: '#d97706',
    gridClass: 'bento-span-1',
    badgeText: '1-CLICK VERIFY FIX',
  },
  {
    id: 'ai-intelligence',
    title: 'AI grounded in real infrastructure evidence.',
    subtitle: 'AI Security Intelligence (Roadmap)',
    description: 'Deterministic rules detect findings reliably; AI assists with investigation context, prioritization, and fix explanations—never blind AWS mutations.',
    icon: Cpu,
    color: '#e11d48',
    gridClass: 'bento-span-3',
    badgeText: 'EVIDENCE-GROUNDED AI',
  },
];

export default function WorkflowSection() {
  return (
    <section className="workflow-section-white" id="workflow">
      <div className="workflow-container">
        
        {/* Centered Section Header */}
        <motion.div 
          className="workflow-header"
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="workflow-title-dark">Built for Vendor Security Reviews</h2>
          <p className="workflow-subtitle-dark">
            Read-only AWS scanning mapped to SOC 2 &amp; CIS v7.1.0.
          </p>
        </motion.div>

        {/* Bento Grid Matrix (Engine Architecture) */}
        <div className="bento-white-matrix">
          {enginePillars.map((item, idx) => {
            const IconComponent = item.icon;

            return (
              <motion.div
                key={item.id}
                className={`bento-card-white ${item.gridClass}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={MOTION_VIEWPORT}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: MOTION_EASE }}
              >
                <div className="bento-card-top">
                  <div className="bento-icon-badge" style={{ background: `${item.color}10`, borderColor: `${item.color}25` }}>
                    <IconComponent size={22} color={item.color} />
                  </div>
                </div>

                <div className="bento-card-body">
                  <h3 className="bento-card-title">{item.title}</h3>
                  <span className="bento-card-subtitle">{item.subtitle}</span>
                  <p className="bento-card-desc">{item.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Tech Specifications Bar (Updated with Core MVP Specs) */}
        <motion.div
          className="engine-tech-spec-bar"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="tech-spec-item">
            <span className="spec-label">ONBOARDING</span>
            <span className="spec-value">&lt; 3 Min CloudFormation Stack</span>
          </div>
          <div className="tech-spec-item">
            <span className="spec-label">ACCESS MODEL</span>
            <span className="spec-value">Read-Only STS (900s In-Memory)</span>
          </div>
          <div className="tech-spec-item">
            <span className="spec-label">COMPLIANCE</span>
            <span className="spec-value">SOC 2 &amp; CIS AWS v7.1.0</span>
          </div>
          <div className="tech-spec-item">
            <span className="spec-label">OUTPUTS</span>
            <span className="spec-value">Terraform HCL, AWS CLI &amp; 2-Page PDF</span>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
