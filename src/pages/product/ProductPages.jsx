import React from 'react';
import { isTestingMode } from '../../lib/testingMode';
import {
  Cloud,
  ScanSearch,
  ShieldAlert,
  FileCheck,
  Plug,
  KeyRound,
  Code2,
  FileText,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import PageShell from '../../components/PageShell';

const SEED_TOP_10 = [
  { id: 'IAM-01', service: 'IAM', severity: 'CRITICAL', framework: 'SOC 2 CC6.1', desc: 'Root account MFA enabled & zero active root access keys' },
  { id: 'IAM-02', service: 'IAM', severity: 'CRITICAL', framework: 'SOC 2 CC6.1', desc: 'No IAM users with AdministratorAccess without MFA' },
  { id: 'IAM-03', service: 'IAM', severity: 'HIGH', framework: 'SOC 2 CC6.2', desc: 'No unused IAM access keys older than 90 days' },
  { id: 'S3-01', service: 'S3', severity: 'CRITICAL', framework: 'SOC 2 CC6.1', desc: 'Account-level & bucket-level Block Public Access enabled' },
  { id: 'S3-02', service: 'S3', severity: 'MEDIUM', framework: 'SOC 2 CC6.7', desc: 'Default server-side encryption (SSE-S3 or KMS) enabled' },
  { id: 'EC2-01', service: 'EC2', severity: 'CRITICAL', framework: 'SOC 2 CC6.6', desc: 'No Security Groups open to 0.0.0.0/0 on 22, 3389, 5432, 3306' },
  { id: 'EC2-02', service: 'EC2', severity: 'MEDIUM', framework: 'SOC 2 CC6.7', desc: 'EBS default encryption enabled per active region' },
  { id: 'RDS-01', service: 'RDS', severity: 'CRITICAL', framework: 'SOC 2 CC6.6', desc: 'RDS instances are not PubliclyAccessible' },
  { id: 'RDS-02', service: 'RDS', severity: 'HIGH', framework: 'SOC 2 A1.2', desc: 'RDS automated backups and encryption at rest enabled' },
  { id: 'LOG-01', service: 'CloudTrail', severity: 'HIGH', framework: 'SOC 2 CC7.2', desc: 'Multi-region CloudTrail logging active and writing to S3' },
];

function BottomCta({ onOpenModal }) {
  return (
    <div className="ps-cta-band">
      <div>
        <h2>Get your 0-100 AWS Securiq Score in 3 minutes</h2>
        <p>Connect read-only via 1-click CloudFormation with zero static IAM keys.</p>
      </div>
      <button type="button" className="ps-cta-band-btn" onClick={onOpenModal}>
        <span>{isTestingMode() ? 'Start 7 Days Free Trial' : 'Get Early Access'}</span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function ProductOverviewPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Automated AWS CSPM for Seed SaaS"
      subtitle="Connect your AWS account read-only in under 3 minutes, get a weighted 0-100 Securiq Score, fix failing checks with Terraform HCL & AWS CLI, and export a 2-page Buyer Security PDF."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="View Pricing"
      onSecondaryCta={() => onNavigate('pricing')}
    >
      <div className="ps-grid-3">
        <div className="ps-card">
          <div className="ps-card-icon"><KeyRound size={20} /></div>
          <h2 className="ps-card-title">1. Read-Only CloudFormation</h2>
          <p className="ps-card-text">
            Launches an IAM role trusting Securiq with a server-locked UUIDv4 ExternalId and AWS-managed SecurityAudit + ViewOnlyAccess policies.
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><ScanSearch size={20} /></div>
          <h2 className="ps-card-title">2. Seed Top 10 Scan &amp; Score</h2>
          <p className="ps-card-text">
            Scans enabled AWS regions for 10 high-signal IAM, S3, EC2, RDS, and CloudTrail checks and computes your 0-100 Securiq Score.
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><Code2 size={20} /></div>
          <h2 className="ps-card-title">3. Fix, Verify &amp; Export PDF</h2>
          <p className="ps-card-text">
            Copy resource-specific Terraform HCL or AWS CLI fixes, click Verify Fix to re-scan, and export an unbranded 2-page Buyer PDF.
          </p>
        </div>
      </div>

      <div>
        <h2 className="ps-section-heading">Explore Platform Capabilities</h2>
        <div className="ps-grid-3">
          {[
            { title: 'Cloud Security', desc: 'Agentless AWS IAM, S3, EC2, RDS, and CloudTrail posture visibility.', route: 'product-cloud-security', icon: Cloud },
            { title: 'Security Scanning', desc: 'Parallel multi-region checks with 900s in-memory STS AssumeRole.', route: 'product-security-scanning', icon: ScanSearch },
            { title: 'Risk Management', desc: 'Critical Blockers vs Compliance Gaps grouped for fast remediation.', route: 'product-risk-management', icon: ShieldAlert },
            { title: 'Compliance', desc: 'Mapped to SOC 2 Trust Services Criteria and CIS AWS v7.1.0.', route: 'product-compliance', icon: FileCheck },
            { title: 'Integrations', desc: 'AWS CloudFormation, Terraform HCL, AWS CLI, and Slack alerts.', route: 'product-integrations', icon: Plug },
            { title: 'Documentation', desc: 'Step-by-step setup and Seed Top 10 technical reference.', route: 'resources-documentation', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                className="ps-card text-left cursor-pointer hover:border-slate-300 transition-colors"
                onClick={() => onNavigate(item.route)}
              >
                <div className="ps-card-icon"><Icon size={18} /></div>
                <h3 className="ps-card-title">{item.title}</h3>
                <p className="ps-card-text">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function CloudSecurityPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="AWS Cloud Security Visibility"
      subtitle="Monitor core AWS infrastructure posture without deploying agents or storing static IAM credentials."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Security & Trust"
      onSecondaryCta={() => onNavigate('company-security')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <div className="ps-card-icon"><Cloud size={20} /></div>
          <h2 className="ps-card-title">What Securiq Covers in AWS</h2>
          <p className="ps-card-text">
            Securiq inspects enabled regions in your AWS account across five core services: IAM (root &amp; admin MFA, 90-day keys), S3 (public access blocks, encryption), EC2 (security group ingress, EBS encryption), RDS (public accessibility, backups/encryption), and CloudTrail (multi-region logging).
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><KeyRound size={20} /></div>
          <h2 className="ps-card-title">Zero Static IAM Keys</h2>
          <p className="ps-card-text">
            Securiq never asks for static access keys. Onboarding uses a 1-click CloudFormation template with a unique server-generated <code>ExternalId</code> and <code>sts.assume_role</code> credentials limited to 900 seconds in memory.
          </p>
        </div>
      </div>

      <div className="ps-card">
        <h2 className="ps-card-title">Honest Scope Note</h2>
        <p className="ps-card-text">
          Securiq v1.0 focuses exclusively on AWS Cloud Security Posture Management (CSPM) for seed-stage SaaS teams. Multi-cloud support (GCP/Azure) and runtime container/host agents are not part of v1.0.
        </p>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function SecurityScanningPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Seed Top 10 Security Scanning"
      subtitle="Parallel, read-only AWS scanning across enabled regions—built to eliminate AWS Security Hub alert fatigue."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="View Checklist"
      onSecondaryCta={() => onNavigate('resources-checklists')}
    >
      <div className="ps-grid-3">
        <div className="ps-card">
          <h2 className="ps-card-title">1. AssumeRole (900s)</h2>
          <p className="ps-card-text">
            Workers call <code>sts.assume_role</code> with your unique <code>ExternalId</code> and discover enabled regions via <code>ec2.describe_regions</code>.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">2. Parallel Collectors</h2>
          <p className="ps-card-text">
            Python <code>boto3</code> collectors evaluate all 10 high-signal checks and upsert findings with JSONB configuration snapshots.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">3. 1-Click Verify Fix</h2>
          <p className="ps-card-text">
            After applying a Terraform HCL or AWS CLI fix, click Verify Fix to re-scan that single resource and mark it <code>PASS</code>.
          </p>
        </div>
      </div>

      <div className="ps-table-wrap">
        <table className="ps-table">
          <thead>
            <tr>
              <th>Rule ID</th>
              <th>Service</th>
              <th>Severity</th>
              <th>SOC 2 Control</th>
              <th>Check Description</th>
            </tr>
          </thead>
          <tbody>
            {SEED_TOP_10.map((row) => (
              <tr key={row.id}>
                <td><strong>{row.id}</strong></td>
                <td>{row.service}</td>
                <td>{row.severity}</td>
                <td>{row.framework}</td>
                <td>{row.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function RiskManagementPage({ onOpenModal }) {
  return (
    <PageShell
      title="Risk Prioritisation & Remediation"
      subtitle="Group findings into Critical Blockers, Compliance Gaps, and Passing Controls so small teams fix what matters first."
      onPrimaryCta={onOpenModal}
    >
      <div className="ps-grid-3">
        <div className="ps-card">
          <div className="ps-card-icon"><ShieldAlert size={20} /></div>
          <h2 className="ps-card-title">Weighted 0-100 Score</h2>
          <p className="ps-card-text">
            Your Securiq Score weights Critical Blockers (root MFA, public S3 buckets, open DB/SSH ports, public RDS) more heavily than medium hygiene gaps.
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><Code2 size={20} /></div>
          <h2 className="ps-card-title">Resource-Specific Fix Drawer</h2>
          <p className="ps-card-text">
            Clicking any failing finding opens copy-paste Terraform HCL and AWS CLI snippets interpolated with your actual resource ARN and region.
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><MessageSquare size={20} /></div>
          <h2 className="ps-card-title">CRITICAL Regression Alerts</h2>
          <p className="ps-card-text">
            On Seed and Scale plans, Slack webhooks fire only when a newly introduced CRITICAL failure appears—never for repeat findings.
          </p>
        </div>
      </div>

      <div className="ps-card">
        <h2 className="ps-card-title">Current vs. Planned Capabilities</h2>
        <p className="ps-card-text">
          <strong>Available in v1.0:</strong> Weighted 0-100 scoring, Critical/High/Medium grouping, copy-paste Terraform HCL &amp; AWS CLI snippets, 1-click Verify Fix, and Slack CRITICAL alerts.
          <br />
          <strong>Upcoming (Scale tier):</strong> Automated GitHub Pull Request creation for Terraform fixes and 12-month historical audit evidence exports.
        </p>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function CompliancePage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="SOC 2 & CIS AWS v7.1.0 Readiness"
      subtitle="Pre-audit compliance mapping and buyer-ready reporting designed to help seed-stage SaaS teams pass vendor security reviews."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Explore Checklists"
      onSecondaryCta={() => onNavigate('resources-checklists')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <div className="ps-card-icon"><FileCheck size={20} /></div>
          <h2 className="ps-card-title">SOC 2 Trust Services Criteria</h2>
          <p className="ps-card-text">
            Every Seed Top 10 check maps directly to SOC 2 controls including CC6.1 (access controls), CC6.2 (credential lifecycle), CC6.6 (network/boundary protection), CC6.7 (encryption), CC7.2 (logging), and A1.2 (backups).
          </p>
        </div>
        <div className="ps-card">
          <div className="ps-card-icon"><CheckCircle2 size={20} /></div>
          <h2 className="ps-card-title">CIS AWS Foundations v7.1.0</h2>
          <p className="ps-card-text">
            Rules align with current CIS AWS Foundations Benchmark v7.1.0 guidance, outpacing AWS Security Hub&apos;s older v5.0.0 coverage.
          </p>
        </div>
      </div>

      <div className="ps-card">
        <h2 className="ps-card-title">Pre-Audit Readiness, Not Auditor Certification</h2>
        <p className="ps-card-text">
          Securiq provides automated technical posture scoring and an unbranded 2-page Buyer Security Summary PDF (plus a live <code>trust.securiq.co/[org-slug]</code> link on Scale). Securiq does not replace an independent CPA firm for formal SOC 2 Type II attestation.
        </p>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function IntegrationsPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Integrations"
      subtitle="Connect AWS read-only in minutes, remediate in Terraform or AWS CLI, and route critical alerts to Slack."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Read Setup Docs"
      onSecondaryCta={() => onNavigate('resources-documentation')}
    >
      <div className="ps-table-wrap">
        <table className="ps-table">
          <thead>
            <tr>
              <th>Integration</th>
              <th>Category</th>
              <th>Status</th>
              <th>How It Works</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>AWS CloudFormation &amp; STS</strong></td>
              <td>Cloud Provider</td>
              <td>Available (v1.0)</td>
              <td>1-click Quick-Create stack creates a read-only IAM role with ExternalId and 900s STS sessions.</td>
            </tr>
            <tr>
              <td><strong>Terraform HCL &amp; AWS CLI</strong></td>
              <td>Remediation</td>
              <td>Available (v1.0)</td>
              <td>Dynamic copy-paste HCL and CLI snippets interpolated with your failing resource ARNs.</td>
            </tr>
            <tr>
              <td><strong>Slack Incoming Webhooks</strong></td>
              <td>Notifications</td>
              <td>Available (Seed / Scale)</td>
              <td>Sends regression alerts only when a new CRITICAL failure is detected on scheduled scans.</td>
            </tr>
            <tr>
              <td><strong>GitHub PR Auto-Fixes</strong></td>
              <td>Source Control</td>
              <td>Upcoming (Scale)</td>
              <td>Automated pull requests for Terraform HCL remediations (planned for Scale tier).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <BottomCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}
