import React, { useState } from 'react';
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
  const [activeTip, setActiveTip] = useState(null);

  const showTip = (el, item) => {
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(132, Math.min(window.innerWidth - 132, centerX));
    setActiveTip({
      name: item.name,
      status: item.status,
      note: item.note,
      x: clampedX,
      y: rect.top - 10,
    });
  };

  return (
    <section
      className="vp-strip-section"
      aria-label="Supported and upcoming Securiq platforms"
      onMouseLeave={() => setActiveTip(null)}
    >
      <div className="vp-strip-dots" />
      <div className="vp-strip-rail vp-strip-rail-top" />
      <div className="vp-strip-rail vp-strip-rail-bottom" />

      <div className="vp-strip-marquee">
        <div className={`vp-strip-track ${activeTip ? 'paused' : ''}`}>
          {[...PLATFORMS, ...PLATFORMS].map((item, index) => {
            const { Icon } = item;
            return (
              <div className="vp-strip-item" key={`${item.name}-${index}`}>
                <button
                  type="button"
                  className="vp-icon-trigger"
                  aria-label={`${item.name} — ${item.status}${item.note ? `: ${item.note}` : ''}`}
                  onMouseEnter={(e) => showTip(e.currentTarget, item)}
                  onFocus={(e) => showTip(e.currentTarget, item)}
                  onBlur={() => setActiveTip(null)}
                >
                  <Icon size={26} strokeWidth={1.3} />
                </button>
                <span className="vp-strip-cross">+</span>
              </div>
            );
          })}
        </div>
      </div>

      {activeTip && (
        <div
          className="vp-floating-tooltip"
          role="tooltip"
          style={{
            left: `${activeTip.x}px`,
            top: `${activeTip.y}px`,
          }}
        >
          <div className="vp-tooltip-title">
            {activeTip.name} <span className="vp-tooltip-sep">·</span>{' '}
            <span className="vp-tooltip-status">{activeTip.status}</span>
          </div>
          {activeTip.note && <div className="vp-tooltip-note">{activeTip.note}</div>}
        </div>
      )}

      <div className="vp-strip-fade vp-strip-fade-left" />
      <div className="vp-strip-fade vp-strip-fade-right" />
    </section>
  );
}
