import React from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  Lock, 
  Key, 
  Database, 
  AlertTriangle,
  Mail,
  ArrowRight,
  FileCheck
} from 'lucide-react';
import './SecurityPage.css';

export default function SecurityPage({ onOpenModal }) {
  return (
    <div className="security-page-wrapper" id="security-overview">
      <div className="security-page-container">
        
        {/* Main Hero Header */}
        <motion.div 
          className="security-header"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="security-title">Read-Only AWS Security.</h1>
          <p className="security-subtitle">
            Zero static IAM keys, short-lived STS sessions, and transparent data handling.
          </p>
        </motion.div>

        {/* Trendy Light Bento Grid Architecture */}
        <div className="security-bento-grid">
          
          {/* Card 1: Zero Standing Access (#zsa) */}
          <motion.div 
            id="zsa"
            className="security-card card-featured-left"
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="security-card-header">
              <div className="icon-badge badge-blue">
                <Lock size={24} color="#0284c7" />
              </div>
            </div>

            <h2 className="security-card-title">Read-Only IAM Role</h2>
            <p className="security-card-desc">
              Securiq never collects static IAM access keys. Our 1-click CloudFormation stack creates an IAM role trusting Securiq's AWS Account with a server-locked UUIDv4 sts:ExternalId and attaches only AWS-managed SecurityAudit and ViewOnlyAccess policies.
            </p>

            <div className="featured-visual-box">
              <div className="visual-status-item">
                <ShieldCheck size={16} color="#10b981" />
                <span>In-Memory STS Sessions (DurationSeconds=900)</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column Stack */}
          <div className="security-right-stack">
            
            {/* Card 2: IAM & OIDC Tokens (#iam-oidc) */}
            <motion.div 
              id="iam-oidc"
              className="security-card"
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="security-card-header">
                <div className="icon-badge badge-purple">
                  <Key size={22} color="#7c3aed" />
                </div>
              </div>

              <h3 className="security-card-title">Scoped CloudFormation</h3>
              <p className="security-card-desc">
                Each organization receives a unique server-generated ExternalId rendered into a pre-filled AWS CloudFormation Quick-Create URL. 
                Scan workers call sts.assume_role for 15 minutes in memory and scan only enabled AWS regions.
              </p>
            </motion.div>

            {/* Card 3: What We Store (#what-we-store) */}
            <motion.div 
              id="what-we-store"
              className="security-card"
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <div className="security-card-header">
                <div className="icon-badge badge-amber">
                  <Database size={22} color="#d97706" />
                </div>
              </div>

              <h3 className="security-card-title">Minimal Metadata Storage</h3>
              <p className="security-card-desc">
                We store your RoleArn, server-side ExternalId, scan run scores, and JSONB resource configuration metadata needed for the Seed Top 10 checks and Buyer Security PDF. 
                We never store static AWS keys or application database payloads.
              </p>
            </motion.div>

          </div>

          {/* Card 4: SOC 2 & ISO Compliance Roadmap (#compliance-roadmap) */}
          <motion.div 
            id="compliance-roadmap"
            className="security-card"
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="security-card-header">
              <div className="icon-badge badge-emerald">
                <FileCheck size={22} color="#059669" />
              </div>
            </div>

            <h3 className="security-card-title">SOC 2 &amp; CIS Alignment</h3>
            <p className="security-card-desc">
              SOC 2 Type II and ISO 27001 certifications are currently in progress. 
              While we are still in the early stages of our compliance journey, our architecture is designed from the ground up to support these frameworks.
            </p>
          </motion.div>

          {/* Card 5: Responsible Disclosure (#responsible-disclosure) */}
          <motion.div 
            id="responsible-disclosure"
            className="security-card"
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <div className="security-card-header">
              <div className="icon-badge badge-rose">
                <AlertTriangle size={22} color="#e11d48" />
              </div>
            </div>

            <h3 className="security-card-title">Responsible disclosure</h3>
            <p className="security-card-desc">
              If you believe you have discovered a vulnerability in Securiq, please let us know immediately. 
              We will investigate all legitimate reports and do our best to quickly fix the problem.
            </p>

            <button type="button" className="security-text-link" onClick={onOpenModal}>
              <span>Report a vulnerability</span>
              <ArrowRight size={16} />
            </button>
          </motion.div>

        </div>

        {/* Bottom Banner Card: Vendor Security Review */}
        <motion.div 
          id="vendor-review"
          className="security-vendor-banner"
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <div className="vendor-banner-content">
            <h2 className="vendor-title">Clearing a vendor security review?</h2>
            <p className="vendor-desc">
              Request our architecture overview or ask our security team directly.
            </p>
          </div>

          <button type="button" className="btn-vendor-cta" onClick={onOpenModal}>
            <Mail size={18} />
            <span>Contact Security Team</span>
          </button>
        </motion.div>

      </div>
    </div>
  );
}
