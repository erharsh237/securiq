import React from 'react';
import {
  Activity,
  Cloud,
  Cpu,
  Database,
  Eye,
  Fingerprint,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Radio,
  Server,
  ShieldCheck,
  Terminal,
  Webhook,
} from 'lucide-react';
import './ValuePropSection.css';

const GLYPHS = [
  ShieldCheck,
  Cloud,
  KeyRound,
  Database,
  Lock,
  Server,
  Terminal,
  Fingerprint,
  GitBranch,
  Webhook,
  Activity,
  Layers,
  Cpu,
  Eye,
  Globe,
  Radio,
];

export default function ValuePropSection() {
  return (
    <section className="vp-strip-section" aria-hidden="true">
      <div className="vp-strip-dots" />
      <div className="vp-strip-rail vp-strip-rail-top" />
      <div className="vp-strip-rail vp-strip-rail-bottom" />

      <div className="vp-strip-marquee">
        <div className="vp-strip-track">
          {[...GLYPHS, ...GLYPHS].map((Icon, index) => (
            <div className="vp-strip-item" key={index}>
              <Icon size={28} strokeWidth={1.25} />
              <span className="vp-strip-cross">+</span>
            </div>
          ))}
        </div>
      </div>

      <div className="vp-strip-fade vp-strip-fade-left" />
      <div className="vp-strip-fade vp-strip-fade-right" />
    </section>
  );
}
