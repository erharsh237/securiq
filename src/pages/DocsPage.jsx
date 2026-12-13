import React from 'react';
import { ShieldCheck, Terminal, KeyRound, CheckCircle2, ArrowRight } from 'lucide-react';
import './SecurityPage.css';

const SEED_TOP_10 = [
  { id: 'IAM-01', severity: 'CRITICAL', control: 'SOC 2 CC6.1', title: 'Root account MFA enabled & zero active root access keys' },
  { id: 'IAM-02', severity: 'CRITICAL', control: 'SOC 2 CC6.1', title: 'No IAM users with AdministratorAccess without MFA' },
  { id: 'IAM-03', severity: 'HIGH', control: 'SOC 2 CC6.2', title: 'No unused IAM access keys older than 90 days' },
  { id: 'S3-01', severity: 'CRITICAL', control: 'SOC 2 CC6.1', title: 'Account-level & bucket-level Block Public Access enabled' },
  { id: 'S3-02', severity: 'MEDIUM', control: 'SOC 2 CC6.7', title: 'Default server-side encryption (SSE-S3 or KMS) on all buckets' },
  { id: 'EC2-01', severity: 'CRITICAL', control: 'SOC 2 CC6.6', title: 'No Security Groups open to 0.0.0.0/0 on ports 22, 3389, 5432, or 3306' },
  { id: 'EC2-02', severity: 'MEDIUM', control: 'SOC 2 CC6.7', title: 'EBS default encryption enabled per active region' },
  { id: 'RDS-01', severity: 'CRITICAL', control: 'SOC 2 CC6.6', title: 'RDS instances are not PubliclyAccessible' },
  { id: 'RDS-02', severity: 'HIGH', control: 'SOC 2 A1.2', title: 'RDS automated backups and encryption at rest enabled' },
  { id: 'LOG-01', severity: 'HIGH', control: 'SOC 2 CC7.2', title: 'Multi-region CloudTrail logging active and writing to S3' },
];

export default function DocsPage({ onOpenModal }) {
  return (
    <div className="security-page-wrapper" id="docs-overview">
      <div className="security-page-container">
        <div className="security-header">
          <h1 className="security-title">Securiq Documentation</h1>
          <p className="security-subtitle">
            Read-only AWS CloudFormation onboarding, Seed Top 10 checks, and SOC 2 / CIS AWS v7.1.0 mapping.
          </p>
        </div>

        <div className="security-bento-grid">
          <div className="security-card" id="docs-onboarding">
            <div className="security-card-header">
              <div className="icon-badge badge-blue">
                <KeyRound size={22} color="#0284c7" />
              </div>
            </div>
            <h2 className="security-card-title">1. Read-Only CloudFormation Setup</h2>
            <p className="security-card-desc">
              Securiq generates a unique server-side UUIDv4 <code>sts:ExternalId</code> per organization and renders a pre-filled AWS CloudFormation Quick-Create URL. The stack attaches only AWS-managed <code>SecurityAudit</code> and <code>ViewOnlyAccess</code> policies—never static IAM keys.
            </p>
          </div>

          <div className="security-card" id="docs-execution">
            <div className="security-card-header">
              <div className="icon-badge badge-purple">
                <Terminal size={22} color="#7c3aed" />
              </div>
            </div>
            <h2 className="security-card-title">2. STS AssumeRole &amp; Fix Verification</h2>
            <p className="security-card-desc">
              Scan workers call <code>sts.assume_role</code> with <code>DurationSeconds=900</code> in memory, inspect enabled AWS regions, and generate resource-specific Terraform HCL and AWS CLI snippets. Click <strong>Verify Fix</strong> to re-scan a single resource immediately.
            </p>
          </div>
        </div>

        <div className="security-card" id="docs-checklist" style={{ width: '100%', marginTop: '24px' }}>
          <div className="security-card-header">
            <div className="icon-badge badge-emerald">
              <ShieldCheck size={22} color="#059669" />
            </div>
          </div>
          <h2 className="security-card-title">Seed Top 10 AWS Security Checklist</h2>
          <p className="security-card-desc" style={{ marginBottom: '20px' }}>
            Controls checked on every scan, mapped to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0.
          </p>

          <div style={{ display: 'grid', gap: '10px' }}>
            {SEED_TOP_10.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(15, 23, 42, 0.08)',
                  background: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CheckCircle2 size={16} color="#0284c7" />
                  <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{item.id}</strong>
                  <span style={{ fontSize: '0.9rem', color: '#334155' }}>{item.title}</span>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>
                  {item.severity} · {item.control}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="security-vendor-banner" style={{ marginTop: '32px' }}>
          <div className="vendor-banner-content">
            <h2 className="vendor-title">Ready to get your 0-100 Securiq Score?</h2>
            <p className="vendor-desc">
              Request early access to connect your first AWS account in under 3 minutes.
            </p>
          </div>
          <button type="button" className="btn-vendor-cta" onClick={onOpenModal}>
            <span>Get Early Access</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
