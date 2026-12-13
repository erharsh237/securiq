import React, { useState } from 'react';
import { Download, CheckSquare, Square } from 'lucide-react';
import PageShell from '../../components/PageShell';

const CHECKLISTS = [
  {
    id: 'aws-seed-top-10',
    title: 'AWS Seed Top 10 Checklist',
    items: [
      'IAM-01: Enable root account MFA and remove all root access keys',
      'IAM-02: Require MFA for all IAM users with AdministratorAccess',
      'IAM-03: Deactivate unused IAM access keys older than 90 days',
      'S3-01: Enable account-level and bucket-level S3 Block Public Access',
      'S3-02: Enable default SSE-S3 or KMS encryption on all S3 buckets',
      'EC2-01: Remove 0.0.0.0/0 ingress on ports 22, 3389, 5432, and 3306',
      'EC2-02: Enable default EBS encryption in every active AWS region',
      'RDS-01: Set PubliclyAccessible = false on all RDS instances',
      'RDS-02: Enable RDS automated backups and encryption at rest',
      'LOG-01: Enable multi-region CloudTrail logging to S3',
    ],
  },
  {
    id: 'startup-security',
    title: 'Startup Security Checklist',
    items: [
      'Connect AWS read-only via CloudFormation (no static IAM keys)',
      'Establish a baseline 0-100 Securiq Score',
      'Resolve all Critical Blockers in Terraform HCL',
      'Configure Slack alerts for new CRITICAL regressions',
      'Export a 2-page Buyer Security Summary PDF for customer reviews',
    ],
  },
  {
    id: 'soc2-prep',
    title: 'SOC 2 Preparation Checklist',
    items: [
      'CC6.1: Verify MFA and least-privilege IAM & S3 access controls',
      'CC6.2: Audit and rotate IAM access keys older than 90 days',
      'CC6.6: Verify network boundary rules on EC2 security groups and RDS',
      'CC6.7: Confirm encryption at rest across S3, EBS, and RDS',
      'CC7.2: Confirm multi-region CloudTrail audit logging is active',
      'A1.2: Confirm automated RDS database backups are enabled',
    ],
  },
];

export default function ChecklistsPage({ onOpenModal }) {
  const [activeChecklistId, setActiveChecklistId] = useState(CHECKLISTS[0].id);
  const [checkedMap, setCheckedMap] = useState({});

  const active = CHECKLISTS.find((c) => c.id === activeChecklistId) || CHECKLISTS[0];
  const completedCount = active.items.filter((_, idx) => checkedMap[`${active.id}-${idx}`]).length;
  const pct = Math.round((completedCount / active.items.length) * 100);

  const toggleItem = (idx) => {
    const key = `${active.id}-${idx}`;
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadMarkdown = () => {
    const lines = [
      `# ${active.title}`,
      '',
      `Progress: ${completedCount}/${active.items.length} (${pct}%)`,
      '',
      ...active.items.map((item, idx) => `- [${checkedMap[`${active.id}-${idx}`] ? 'x' : ' '}] ${item}`),
      '',
      'Generated from https://securiq.co/resources/checklists',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell
      title="Interactive Security Checklists"
      subtitle="Track your AWS, startup, and SOC 2 readiness progress and export your checklist as Markdown."
      onPrimaryCta={onOpenModal}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        {CHECKLISTS.map((list) => (
          <button
            key={list.id}
            type="button"
            onClick={() => setActiveChecklistId(list.id)}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid rgba(15, 23, 42, 0.14)',
              background: list.id === activeChecklistId ? '#0f172a' : '#ffffff',
              color: list.id === activeChecklistId ? '#ffffff' : '#334155',
            }}
          >
            {list.title}
          </button>
        ))}
      </div>

      <div className="ps-card" style={{ gap: '18px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>{active.title}</h2>
            <p className="ps-card-text">
              {completedCount} of {active.items.length} completed ({pct}%)
            </p>
          </div>
          <button type="button" className="page-shell-btn-secondary" onClick={handleDownloadMarkdown}>
            <Download size={15} />
            <span>Download .md</span>
          </button>
        </div>

        <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: '#0f172a', transition: 'width 0.2s ease' }} />
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {active.items.map((item, idx) => {
            const isChecked = !!checkedMap[`${active.id}-${idx}`];
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleItem(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(15, 23, 42, 0.08)',
                  background: isChecked ? '#f8fafc' : '#ffffff',
                  color: isChecked ? '#64748b' : '#0f172a',
                  textDecoration: isChecked ? 'line-through' : 'none',
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                }}
              >
                {isChecked ? <CheckSquare size={18} color="#0284c7" /> : <Square size={18} color="#64748b" />}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}
