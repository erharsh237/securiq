import React, { useState } from 'react';
import PageShell from '../../components/PageShell';

const GUIDES = [
  {
    id: 'cloud-fundamentals',
    title: 'Cloud Security Fundamentals',
    summary: 'Core IAM, network boundary, encryption, and audit logging principles for AWS accounts.',
    steps: [
      'Enforce hardware or app-based MFA on the AWS root account and delete root access keys.',
      'Require MFA for every IAM user with AdministratorAccess or replace long-lived users with federated SSO.',
      'Enable CloudTrail across all AWS regions into a protected S3 audit bucket.',
    ],
  },
  {
    id: 'misconfig-prevention',
    title: 'Cloud Misconfiguration Prevention',
    summary: 'Eliminate public S3 buckets, unencrypted EBS volumes, and open database security groups.',
    steps: [
      'Enable S3 Account-Level Block Public Access and bucket-level public access blocks.',
      'Restrict Security Group ingress on ports 22, 3389, 5432, and 3306 away from 0.0.0.0/0.',
      'Enable default EBS encryption in every active AWS region.',
    ],
  },
  {
    id: 'risk-assessment',
    title: 'Security Risk Assessment',
    summary: 'Prioritize cloud findings by blast radius instead of raw alert volume.',
    steps: [
      'Separate Critical Blockers (public data, missing root MFA, public RDS) from medium hygiene gaps.',
      'Track first-detected and resolved timestamps so regressions are caught immediately.',
      'Verify every remediation against the live AWS API before closing the finding.',
    ],
  },
  {
    id: 'soc2-readiness',
    title: 'SOC 2 Readiness for Seed SaaS',
    summary: 'Map technical AWS controls to SOC 2 Trust Services Criteria before hiring an auditor.',
    steps: [
      'Map IAM and S3 access controls to CC6.1 and credential rotation to CC6.2.',
      'Map security groups and RDS network isolation to CC6.6 and encryption at rest to CC6.7.',
      'Map CloudTrail logging to CC7.2 and RDS automated backups to A1.2.',
    ],
  },
  {
    id: 'startup-checklist',
    title: 'Startup Security Baseline',
    summary: 'A practical security baseline for 2-25 person engineering teams without a security hire.',
    steps: [
      'Connect AWS read-only via CloudFormation in under 3 minutes to benchmark your 0-100 score.',
      'Resolve Critical Blockers first using copy-paste Terraform HCL or AWS CLI snippets.',
      'Export a 2-page Buyer Security Summary PDF for enterprise customer security reviews.',
    ],
  },
  {
    id: 'infra-best-practices',
    title: 'Infrastructure Security Best Practices',
    summary: 'Keep cloud posture declarative in Terraform and prevent drift.',
    steps: [
      'Apply security fixes in Terraform HCL rather than one-off AWS Console edits.',
      'Run daily scheduled posture checks to catch manual console drift early.',
      'Route only new CRITICAL regressions to Slack to avoid alert fatigue.',
    ],
  },
];

export default function GuidesPage({ onOpenModal, onNavigate }) {
  const [selectedId, setSelectedId] = useState(GUIDES[0].id);
  const active = GUIDES.find((g) => g.id === selectedId) || GUIDES[0];

  return (
    <PageShell
      title="Cloud Security Guides"
      subtitle="Structured, practical guides on AWS security fundamentals, misconfiguration prevention, and SOC 2 readiness."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Interactive Checklists"
      onSecondaryCta={() => onNavigate('resources-checklists')}
    >
      <div className="ps-grid-3">
        {GUIDES.map((guide) => {
          const isSelected = guide.id === selectedId;
          return (
            <button
              key={guide.id}
              type="button"
              onClick={() => setSelectedId(guide.id)}
              className="ps-card text-left cursor-pointer"
              style={{
                borderColor: isSelected ? '#0f172a' : 'rgba(15, 23, 42, 0.08)',
              }}
            >
              <h2 className="ps-card-title">{guide.title}</h2>
              <p className="ps-card-text">{guide.summary}</p>
            </button>
          );
        })}
      </div>

      <div className="ps-card" style={{ gap: '14px' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{active.title}</h2>
        <p className="ps-card-text">{active.summary}</p>
        <ol style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '10px', color: '#334155', fontSize: '0.94rem' }}>
          {active.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </PageShell>
  );
}
