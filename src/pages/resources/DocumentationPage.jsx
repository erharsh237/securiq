import React, { useState } from 'react';
import PageShell from '../../components/PageShell';

const DOC_SECTIONS = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Connect your AWS account read-only and generate your first 0-100 Securiq Score in under 3 minutes.',
    blocks: [
      {
        heading: 'Prerequisites',
        body: 'You need an AWS account with permissions to launch a CloudFormation IAM role stack. Securiq never collects static IAM access keys.',
      },
      {
        heading: '3-Step Onboarding Flow',
        body: '1) Sign in to Securiq and copy your server-generated ExternalId. 2) Click Launch Read-Only Stack in AWS to create the IAM role with SecurityAudit and ViewOnlyAccess. 3) Paste the resulting RoleArn to trigger your initial scan.',
      },
    ],
  },
  {
    id: 'cloud-connection',
    title: 'Cloud Connection Guide',
    summary: 'How Securiq establishes zero-trust, read-only access using CloudFormation and STS AssumeRole.',
    blocks: [
      {
        heading: 'Trust Policy & ExternalId',
        body: 'Each organization receives a unique UUIDv4 ExternalId generated strictly server-side. The CloudFormation template enforces an sts:ExternalId condition on sts:AssumeRole.',
      },
      {
        heading: '900-Second In-Memory Sessions',
        body: 'Scan workers call sts.assume_role with DurationSeconds=900. Temporary credentials stay strictly in worker memory and are never persisted to disk or database.',
      },
    ],
  },
  {
    id: 'security-scanning',
    title: 'Security Scanning Guide',
    summary: 'How enabled AWS regions and the Seed Top 10 checks are evaluated.',
    blocks: [
      {
        heading: 'Enabled Region Discovery',
        body: 'Workers call ec2.describe_regions(AllRegions=False) so only active regions in your account are scanned.',
      },
      {
        heading: 'Seed Top 10 Ruleset',
        body: 'Collectors run in parallel across IAM-01..03, S3-01..02, EC2-01..02, RDS-01..02, and LOG-01, upserting findings with raw JSONB configuration snapshots.',
      },
    ],
  },
  {
    id: 'understanding-findings',
    title: 'Understanding Findings',
    summary: 'How Securiq groups risks, computes the 0-100 score, and verifies fixes.',
    blocks: [
      {
        heading: 'Grouped Buckets',
        body: 'Dashboard findings are organized into Critical Blockers, Compliance Gaps, and Passing Controls, mapped to SOC 2 Trust Services Criteria and CIS AWS v7.1.0.',
      },
      {
        heading: 'Verify Fix Workflow',
        body: 'Click any finding to open the Fix Drawer with resource-interpolated Terraform HCL and AWS CLI snippets. After applying the fix, click Verify Fix to re-scan that single resource.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'FAQ & Troubleshooting',
    summary: 'Common setup checks for RoleArn validation and regional permissions.',
    blocks: [
      {
        heading: 'AssumeRole AccessDenied',
        body: 'Verify that the ExternalId in the IAM role trust policy matches the UUIDv4 shown on /connect and that SecurityAudit + ViewOnlyAccess are attached.',
      },
      {
        heading: 'Buyer Security Summary PDF',
        body: 'On Seed ($149/mo) and Scale ($399/mo), export an unbranded 2-page Buyer Security Summary PDF or share your live trust.securiq.co/[org-slug] link from /report.',
      },
    ],
  },
];

export default function DocumentationPage({ onOpenModal, onNavigate }) {
  const [activeId, setActiveId] = useState(DOC_SECTIONS[0].id);
  const current = DOC_SECTIONS.find((s) => s.id === activeId) || DOC_SECTIONS[0];

  return (
    <PageShell
      title="Securiq Documentation"
      subtitle="Technical documentation for CloudFormation onboarding, STS AssumeRole scanning, and Seed Top 10 remediation."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Security Checklists"
      onSecondaryCta={() => onNavigate('resources-checklists')}
    >
      <div id="docs-onboarding" style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 260px) 1fr', gap: '24px', alignItems: 'start' }} className="docs-layout-grid">
        <nav aria-label="Documentation sections" className="ps-card" style={{ padding: '12px', gap: '4px' }}>
          {DOC_SECTIONS.map((sec) => {
            const active = sec.id === activeId;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveId(sec.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: active ? 600 : 500,
                  background: active ? '#0f172a' : 'transparent',
                  color: active ? '#ffffff' : '#475569',
                }}
              >
                {sec.title}
              </button>
            );
          })}
        </nav>

        <div className="ps-card" style={{ gap: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0' }}>{current.title}</h2>
            <p className="ps-card-text">{current.summary}</p>
          </div>
          {current.blocks.map((block) => (
            <div key={block.heading} style={{ paddingTop: '14px', borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
              <h3 className="ps-card-title" style={{ marginBottom: '6px' }}>{block.heading}</h3>
              <p className="ps-card-text">{block.body}</p>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
