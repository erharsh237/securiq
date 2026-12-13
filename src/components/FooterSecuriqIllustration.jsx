import React from 'react';
import {
  Cloud,
  KeyRound,
  ShieldCheck,
  Eye,
  Lock,
  FileCheck,
  Terminal,
  Activity,
} from 'lucide-react';

export default function FooterSecuriqIllustration() {
  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        maxWidth: '1520px',
        margin: '0 auto',
        padding: '20px 36px 36px',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <svg
        viewBox="0 0 1400 380"
        fill="none"
        style={{ width: '100%', height: 'auto', maxHeight: '400px', overflow: 'visible' }}
      >
        {/* Wide Intersecting Orbit Rings */}
        <ellipse cx="520" cy="190" rx="230" ry="150" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
        <ellipse cx="880" cy="190" rx="230" ry="150" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
        <ellipse cx="700" cy="190" rx="185" ry="118" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" strokeDasharray="3 6" />
        <circle cx="200" cy="190" r="78" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="2 5" />
        <circle cx="1200" cy="190" r="78" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="2 5" />

        {/* Connecting Horizontal Guides */}
        <line x1="60" y1="190" x2="290" y2="190" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="3 6" />
        <line x1="1110" y1="190" x2="1340" y2="190" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="3 6" />

        {/* Subtle Geometric Accents */}
        <path d="M360 112h10M365 107v10" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M1030 112h10M1035 107v10" stroke="#facc15" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="395" y="254" width="8" height="8" stroke="#38bdf8" strokeWidth="1.4" />
        <circle cx="995" cy="258" r="4.5" stroke="#facc15" strokeWidth="1.4" />
        <circle cx="700" cy="68" r="4.5" stroke="#38bdf8" strokeWidth="1.4" />
        <path d="M475 118l7 7M482 118l-7 7" stroke="#facc15" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M918 246l7 7M925 246l-7 7" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />

        {/* Center Offset-Outline Wordmark: SECURIQ */}
        <text
          x="704"
          y="214"
          textAnchor="middle"
          fill="none"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.6"
          fontFamily="'Bitcount Grid Double', 'Inter', system-ui, sans-serif"
          fontSize="88"
          fontWeight="500"
          letterSpacing="0.08em"
        >
          SECURIQ
        </text>
        <text
          x="700"
          y="210"
          textAnchor="middle"
          fill="#38bdf8"
          fontFamily="'Bitcount Grid Double', 'Inter', system-ui, sans-serif"
          fontSize="88"
          fontWeight="500"
          letterSpacing="0.08em"
        >
          SECURIQ
        </text>

        {/* Orbiting Icon Nodes */}
        {[
          { x: 500, y: 46, label: 'CLOUD SECURITY', Icon: Cloud },
          { x: 900, y: 46, label: 'SOC 2 & CIS', Icon: FileCheck },
          { x: 185, y: 168, label: 'READ-ONLY IAM', Icon: KeyRound },
          { x: 1215, y: 168, label: 'MONITORING', Icon: Eye },
          { x: 350, y: 294, label: 'PROTECTION', Icon: ShieldCheck },
          { x: 580, y: 318, label: 'ZERO STATIC KEYS', Icon: Lock },
          { x: 820, y: 318, label: 'TERRAFORM HCL', Icon: Terminal },
          { x: 1050, y: 294, label: 'SCANNING', Icon: Activity },
        ].map(({ x, y, label, Icon }) => (
          <g key={label} transform={`translate(${x}, ${y})`}>
            <rect
              x="-22"
              y="-22"
              width="44"
              height="44"
              rx="10"
              fill="#05070d"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
            />
            <g transform="translate(-10, -10)">
              <Icon size={20} color="#f8fafc" strokeWidth={1.6} />
            </g>
            <text
              x="0"
              y="36"
              textAnchor="middle"
              fill="#94a3b8"
              fontFamily="Inter, system-ui, sans-serif"
              fontSize="10"
              fontWeight="600"
              letterSpacing="0.14em"
            >
              {label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
