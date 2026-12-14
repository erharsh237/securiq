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
    id: 'readonly-iam',
    title: 'Read-Only AWS IAM',
    subtitle: 'CloudFormation + ExternalId',
    description: 'Assumes SecurityAudit and ViewOnlyAccess via a server-generated ExternalId with 900s STS sessions. Zero static keys.',
    icon: Lock,
    color: '#2563eb',
    gridClass: 'bento-span-2',
    badgeText: 'STS EXTERNALID (900S TTL)',
  },
  {
    id: 'seed-top-10',
    title: 'Seed Top 10 Checks',
    subtitle: 'IAM, S3, EC2, RDS & CloudTrail',
    description: 'Scans enabled AWS regions for root/admin MFA, 90-day keys, S3 public access & encryption, open SG ports, EBS, RDS, and CloudTrail.',
    icon: Target,
    color: '#7c3aed',
    gridClass: 'bento-span-1',
    badgeText: 'HIGH-SIGNAL CHECKS',
  },
  {
    id: 'cis-soc2',
    title: 'SOC 2 & CIS AWS v7.1.0',
    subtitle: 'Outpaces Security Hub v5.0.0',
    description: 'Maps every finding to SOC 2 Trust Services Criteria (CC6.1–CC7.2, A1.2) and CIS AWS Benchmark v7.1.0.',
    icon: ShieldCheck,
    color: '#059669',
    gridClass: 'bento-span-1',
    badgeText: 'PRE-AUDIT ALIGNMENT',
  },
  {
    id: 'fix-drawer',
    title: 'Terraform & CLI Fixes',
    subtitle: '1-Click Verify Fix',
    description: 'Resource-specific Terraform HCL and AWS CLI snippets with a 1-click Verify Fix single-resource re-scan.',
    icon: Code2,
    color: '#0284c7',
    gridClass: 'bento-span-1',
    badgeText: 'TERRAFORM & AWS CLI',
  },
  {
    id: 'slack-alerts',
    title: 'Slack Regression Alerts',
    subtitle: 'New CRITICAL Failures',
    description: 'Daily scans send Slack alerts only when a new CRITICAL failure is introduced.',
    icon: Zap,
    color: '#d97706',
    gridClass: 'bento-span-1',
    badgeText: 'CRITICAL REGRESSIONS',
  },
  {
    id: 'trust-pdf',
    title: 'Buyer Security Evidence',
    subtitle: 'Seed: 2-Page PDF · Scale: Trust Page',
    description: 'Export an unbranded 2-page Buyer Security Summary PDF on Seed, or share a live Trust Page and 12-month audit export on Scale.',
    icon: Activity,
    color: '#e11d48',
    gridClass: 'bento-span-3',
    badgeText: 'TRUST.SECURIQ.CO',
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
