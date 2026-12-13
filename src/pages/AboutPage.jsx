import React from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  Cpu, 
  Lock, 
  Sparkles, 
  CheckCircle2, 
  Zap, 
  ArrowRight, 
  Code2, 
  Target
} from 'lucide-react';
import './AboutPage.css';

const coreValues = [
  {
    icon: Target,
    title: 'Seed Top 10 Signal',
    description: 'AWS Security Hub floods small teams with hundreds of noisy alerts. Securiq focuses on the 10 critical IAM, S3, EC2, RDS, and CloudTrail checks enterprise buyers actually verify.',
    badge: 'HIGH SIGNAL',
    color: '#0284c7',
  },
  {
    icon: Lock,
    title: 'Zero Static Keys',
    description: 'Connect in under 3 minutes with a 1-click read-only CloudFormation role, unique sts:ExternalId, and 900-second in-memory STS sessions.',
    badge: 'READ-ONLY',
    color: '#7c3aed',
  },
  {
    icon: Code2,
    title: 'Copy-Paste HCL & CLI',
    description: 'Every failing check comes with resource-specific Terraform HCL and AWS CLI snippets, 1-click Verify Fix, and a 2-page Buyer Security PDF.',
    badge: 'ACTIONABLE',
    color: '#059669',
  },
];

export default function AboutPage({ onOpenModal, onOpenContactModal }) {
  return (
    <div className="about-page-wrapper">
      <div className="about-page-container">
        
        {/* Main Hero Header */}
        <motion.div 
          className="about-header"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="about-title">Pass Security Reviews Without Vanta.</h1>
          <p className="about-subtitle">
            Automated AWS CSPM and 0-100 compliance scoring for seed-stage SaaS teams.
          </p>
        </motion.div>

        {/* 3 Column Values Bento Grid */}
        <div className="about-values-grid">
          {coreValues.map((item, index) => {
            const IconComponent = item.icon;

            return (
              <motion.div
                key={item.title}
                className="about-card"
                initial={{ opacity: 0, y: 35 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.12 }}
              >
                <div className="about-card-top">
                  <div 
                    className="about-icon-badge"
                    style={{ background: `${item.color}12`, borderColor: `${item.color}30` }}
                  >
                    <IconComponent size={24} color={item.color} />
                  </div>
                </div>

                <h3 className="about-card-title">{item.title}</h3>
                <p className="about-card-desc">{item.description}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Story & Philosophy Section */}
        <motion.div 
          className="about-story-section"
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <div className="story-header">
            <h2 className="story-title">Why Seed Startups Need Securiq</h2>
          </div>

          <div className="story-grid">
            <div className="story-column">
              <h3 className="story-col-title">The Seed-Stage Catch-22</h3>
              <p className="story-text">
                Enterprise buyers send 100-question security reviews before signing a deal, yet seed startups (2-25 engineers) don't have a dedicated security engineer or $10k+/yr to spend on Vanta—and AWS Security Hub leaves them buried in alert fatigue.
              </p>
            </div>

            <div className="story-column">
              <h3 className="story-col-title">The Securiq Loop</h3>
              <p className="story-text">
                Connect your AWS account read-only via 1-click CloudFormation in under 3 minutes, get your weighted 0-100 Securiq Score mapped to SOC 2 &amp; CIS v7.1.0, fix issues with Terraform HCL / AWS CLI snippets, and export a 2-page Buyer Security PDF.
              </p>
            </div>
          </div>

          {/* Metric Highlights Row */}
          {/* TODO: Replace metrics below with real verified benchmark data prior to public release */}
          <div className="about-metrics-row">
            <div className="metric-box">
              <span className="metric-num">High</span>
              <span className="metric-label">Alert Noise Filtering</span>
            </div>
            <div className="metric-box">
              <span className="metric-num">1 Click</span>
              <span className="metric-label">Human Approval Model</span>
            </div>
            <div className="metric-box">
              <span className="metric-num">Rapid</span>
              <span className="metric-label">Detection to PR Generation</span>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
