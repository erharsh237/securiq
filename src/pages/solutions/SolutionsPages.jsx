import React from 'react';
import { Rocket, Building2, Shield, Code2, ArrowRight } from 'lucide-react';
import PageShell from '../../components/PageShell';

function SolutionsCta({ onOpenModal }) {
  return (
    <div className="ps-cta-band">
      <div>
        <h2>See your AWS Securiq Score in under 3 minutes</h2>
        <p>Start free with 1 AWS account, or upgrade to Seed ($149/mo) for daily scans and Buyer PDFs.</p>
      </div>
      <button type="button" className="ps-cta-band-btn" onClick={onOpenModal}>
        <span>Get Early Access</span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function StartupsSolutionPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="AWS Security for Seed-Stage Startups"
      subtitle="Pass enterprise vendor security reviews with 2-25 employees and no dedicated security engineer—without $10k+/yr compliance contracts."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="See Startup Pricing"
      onSecondaryCta={() => onNavigate('pricing')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <div className="ps-card-icon"><Rocket size={20} /></div>
          <h2 className="ps-card-title">The Enterprise Deal Bottleneck</h2>
          <p className="ps-card-text">
            Your first enterprise customer sends a security questionnaire before signing. Buying Vanta costs $10k+/yr and takes weeks, while enabling AWS Security Hub floods your CTO with hundreds of low-signal alerts.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">From Connect to Buyer PDF in One Afternoon</h2>
          <p className="ps-card-text">
            Connect AWS read-only via CloudFormation in under 3 minutes, fix the Seed Top 10 blockers using copy-paste Terraform or CLI snippets, and export a 2-page Buyer Security Summary PDF to unblock procurement.
          </p>
        </div>
      </div>

      <SolutionsCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function GrowingBusinessesSolutionPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Solutions for Growing SaaS Teams"
      subtitle="Prevent security regressions as your engineering org adds AWS accounts, staging environments, and enterprise customers."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Compare Seed & Scale"
      onSecondaryCta={() => onNavigate('pricing')}
    >
      <div className="ps-grid-3">
        <div className="ps-card">
          <div className="ps-card-icon"><Building2 size={20} /></div>
          <h2 className="ps-card-title">Multi-Account AWS Coverage</h2>
          <p className="ps-card-text">
            Track up to 3 AWS accounts on Seed ($149/mo) or unlimited AWS accounts on Scale ($399/mo) from a single Securiq Score dashboard.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">Daily Regression Catching</h2>
          <p className="ps-card-text">
            Automated daily scans detect newly opened security groups or public S3 buckets and alert your Slack channel only on new CRITICAL regressions.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">Hosted Trust Page &amp; Evidence</h2>
          <p className="ps-card-text">
            Share a live <code>trust.securiq.co/[org-slug]</code> link and export 12-month audit evidence on Scale as you prepare for formal SOC 2.
          </p>
        </div>
      </div>

      <SolutionsCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function SecurityTeamsSolutionPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Securiq for Security Teams"
      subtitle="Zero-trust read-only AWS posture monitoring aligned to SOC 2 Trust Services Criteria and CIS AWS v7.1.0."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Read Security & Trust"
      onSecondaryCta={() => onNavigate('company-security')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <div className="ps-card-icon"><Shield size={20} /></div>
          <h2 className="ps-card-title">Strict Least-Privilege Access</h2>
          <p className="ps-card-text">
            Securiq uses only AWS-managed <code>SecurityAudit</code> and <code>ViewOnlyAccess</code> policies with a server-locked <code>sts:ExternalId</code> and 900-second in-memory STS sessions.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">Audit-Ready Control Mapping</h2>
          <p className="ps-card-text">
            Every finding records <code>first_detected_at</code>, <code>resolved_at</code>, raw JSONB resource config, and SOC 2 / CIS v7.1.0 control references—ready for buyer reviews.
          </p>
        </div>
      </div>

      <SolutionsCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}

export function EngineeringTeamsSolutionPage({ onOpenModal, onNavigate }) {
  return (
    <PageShell
      title="Securiq for Engineering Teams"
      subtitle="Fix AWS misconfigurations in minutes with resource-interpolated Terraform HCL and AWS CLI commands—not vague PDF tickets."
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="See Seed Top 10 Checks"
      onSecondaryCta={() => onNavigate('product-security-scanning')}
    >
      <div className="ps-grid-2">
        <div className="ps-card">
          <div className="ps-card-icon"><Code2 size={20} /></div>
          <h2 className="ps-card-title">Exact Terraform HCL &amp; AWS CLI Snippets</h2>
          <p className="ps-card-text">
            Open any failing check in the Fix Drawer to copy Terraform HCL or AWS CLI commands pre-populated with your failing bucket name, security group ID, or RDS ARN.
          </p>
        </div>
        <div className="ps-card">
          <h2 className="ps-card-title">Instant 1-Click Verify Fix</h2>
          <p className="ps-card-text">
            Once you apply the change, click <strong>Verify Fix</strong> to re-scan that single AWS resource immediately and confirm your Securiq Score increases.
          </p>
        </div>
      </div>

      <SolutionsCta onOpenModal={onOpenModal} />
    </PageShell>
  );
}
