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
    name: 'AWS',
    status: 'Live',
    note: 'CSPM, STS AssumeRole & Real-Time Monitoring',
    Icon: Cloud,
  },
  {
    name: 'GitHub',
    status: 'Coming Soon',
    note: 'GitHub Terraform PR Guard App & SOC 2 / ISO 27001 Evidence Exports',
    Icon: GitPullRequest,
  },
  {
    name: 'SOC 2 & ISO 27001',
    status: 'Coming Soon',
    note: 'Automated Evidence Exports',
    Icon: FileCheck2,
  },
  {
    name: 'Google Cloud (GCP)',
    status: 'Coming Soon',
    Icon: CloudCog,
  },
  {
    name: 'Microsoft Azure',
    status: 'Coming Soon',
    Icon: Layers,
  },
  {
    name: 'Kubernetes',
    status: 'Coming Soon',
    Icon: Container,
  },
  {
    name: 'Cloudflare',
    status: 'Coming Soon',
    Icon: Globe,
  },
  {
    name: 'DigitalOcean',
    status: 'Coming Soon',
    Icon: Database,
  },
  {
    name: 'GitLab & Bitbucket',
    status: 'Coming Soon',
    note: 'Terraform PR Guard App',
    Icon: GitBranch,
  },
  {
    name: 'Vanta & Drata',
    status: 'Coming Soon',
    note: 'SOC 2 & ISO 27001 Evidence Exports',
    Icon: CheckCircle2,
  },
  {
    name: 'Okta & Entra ID',
    status: 'Coming Soon',
    Icon: KeyRound,
  },
  {
    name: 'Terraform',
    status: 'Live',
    note: 'Pre-Deploy HCL Guard & GitHub PR App (Coming Soon)',
    Icon: Terminal,
  },
  {
    name: 'Docker & ECR',
    status: 'Coming Soon',
    Icon: Box,
  },
  {
    name: 'Multi-Cloud',
    status: 'Coming Soon',
    Icon: ShieldCheck,
  },
  {
    name: 'Sprinto & Secureframe',
    status: 'Coming Soon',
    note: 'SOC 2 & ISO 27001 Evidence Exports',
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
                  aria-label={`${item.name} — ${item.status}${item.note ? `: ${item.note}` : ''}`}
                >
                  <Icon size={26} strokeWidth={1.3} />
                  <div className="vp-tooltip" role="tooltip">
                    <div className="vp-tooltip-title">
                      {item.name} <span className="vp-tooltip-sep">·</span>{' '}
                      <span className="vp-tooltip-status">{item.status}</span>
                    </div>
                    {item.note && <div className="vp-tooltip-note">{item.note}</div>}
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
