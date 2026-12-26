import React from 'react';
import {
  Box,
  Boxes,
  CheckCircle2,
  Cloud,
  CloudCog,
  Container,
  Database,
  FileCheck2,
  GitBranch,
  GitPullRequest,
  Globe,
  KeyRound,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import './ValuePropSection.css';

const PLATFORMS = [
  {
    name: 'Amazon Web Services (AWS)',
    badge: 'Live',
    detail: 'Cross-account STS AssumeRole, CSPM & Scale real-time monitoring',
    Icon: Cloud,
  },
  {
    name: 'GitHub',
    badge: 'Coming Soon',
    detail: 'GitHub Terraform PR Guard App & SOC 2 / ISO 27001 evidence exports',
    Icon: GitPullRequest,
  },
  {
    name: 'SOC 2 & ISO 27001',
    badge: 'Coming Soon',
    detail: 'Automated SOC 2 / ISO 27001 evidence exports & auditor bundles',
    Icon: FileCheck2,
  },
  {
    name: 'Google Cloud (GCP)',
    badge: 'Coming Soon',
    detail: 'GCP IAM, GCS buckets & Cloud SQL posture monitoring',
    Icon: CloudCog,
  },
  {
    name: 'Microsoft Azure',
    badge: 'Coming Soon',
    detail: 'Azure subscriptions, storage & Entra ID security checks',
    Icon: Layers,
  },
  {
    name: 'Kubernetes (EKS / GKE / AKS)',
    badge: 'Coming Soon',
    detail: 'Cluster RBAC, pod security & container posture',
    Icon: Container,
  },
  {
    name: 'Cloudflare',
    badge: 'Coming Soon',
    detail: 'Edge WAF, DNS & Zero Trust configuration posture',
    Icon: Globe,
  },
  {
    name: 'DigitalOcean',
    badge: 'Coming Soon',
    detail: 'Droplets, Spaces & VPC firewall security checks',
    Icon: Database,
  },
  {
    name: 'GitLab & Bitbucket',
    badge: 'Coming Soon',
    detail: 'Terraform PR Guard App for merge requests & IaC diffs',
    Icon: GitBranch,
  },
  {
    name: 'Vanta & Drata',
    badge: 'Coming Soon',
    detail: 'Direct SOC 2 & ISO 27001 evidence export sync',
    Icon: CheckCircle2,
  },
  {
    name: 'Okta & Entra ID',
    badge: 'Coming Soon',
    detail: 'Identity & SaaS Security Posture Management (SSPM)',
    Icon: KeyRound,
  },
  {
    name: 'Terraform HCL',
    badge: 'Live + Expanding',
    detail: 'GitHub Terraform PR Guard App & pre-deploy HCL analysis',
    Icon: Terminal,
  },
  {
    name: 'Docker & ECR',
    badge: 'Coming Soon',
    detail: 'Container registry & image vulnerability posture',
    Icon: Box,
  },
  {
    name: 'Multi-Cloud Governance',
    badge: 'Coming Soon',
    detail: 'Unified AWS, GCP, Azure & Kubernetes compliance mapping',
    Icon: ShieldCheck,
  },
  {
    name: 'Sprinto & Secureframe',
    badge: 'Coming Soon',
    detail: 'Automated SOC 2 / ISO 27001 evidence exports',
    Icon: Boxes,
  },
];

export default function ValuePropSection() {
  return (
    <section className="vp-strip-section" aria-label="Supported and upcoming Securiq platforms">
      <div className="vp-strip-dots" />
      <div className="vp-strip-rail vp-strip-rail-top" />
      <div className="vp-strip-rail vp-strip-rail-bottom" />

      <div className="vp-strip-marquee">
        <div className="vp-strip-track">
          {[...PLATFORMS, ...PLATFORMS].map((item, index) => {
            const { Icon } = item;
            return (
              <div className="vp-strip-item" key={`${item.name}-${index}`}>
                <div
                  className="vp-icon-trigger"
                  tabIndex={0}
                  aria-label={`${item.name} — ${item.badge}: ${item.detail}`}
                >
                  <Icon size={28} strokeWidth={1.3} />
                  <div className="vp-tooltip" role="tooltip">
                    <div className="vp-tooltip-head">
                      <span className="vp-tooltip-name">{item.name}</span>
                      <span
                        className={`vp-tooltip-badge ${
                          item.badge.startsWith('Live') ? 'live' : 'soon'
                        }`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p className="vp-tooltip-detail">{item.detail}</p>
                  </div>
                </div>
                <span className="vp-strip-cross">+</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="vp-strip-fade vp-strip-fade-left" />
      <div className="vp-strip-fade vp-strip-fade-right" />
    </section>
  );
}
