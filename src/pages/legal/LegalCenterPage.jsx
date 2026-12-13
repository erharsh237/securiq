import React, { useState, useMemo } from 'react';
import { Search, ArrowRight, FileText, ShieldCheck, Scale } from 'lucide-react';
import PageShell from '../../components/PageShell';
import {
  ALL_POLICIES,
  CATEGORY_A_POLICIES,
  CATEGORY_B_POLICIES,
  CATEGORY_C_POLICIES,
  REGULATORY_MATRIX,
  OPERATIONAL_INFORMATION_GAPS,
} from '../../data/policies';

const TABS = [
  { id: 'all', label: `All Policies (${ALL_POLICIES.length})` },
  { id: 'A', label: `Public Legal (${CATEGORY_A_POLICIES.length})` },
  { id: 'B', label: `Customer & Contractual (${CATEGORY_B_POLICIES.length})` },
  { id: 'C', label: `Internal Governance (${CATEGORY_C_POLICIES.length})` },
  { id: 'matrix', label: 'Regulatory Matrix & Gaps' },
];

export default function LegalCenterPage({ onNavigate, onOpenModal }) {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');

  const filteredPolicies = useMemo(() => {
    let base = ALL_POLICIES;
    if (activeTab === 'A') base = CATEGORY_A_POLICIES;
    if (activeTab === 'B') base = CATEGORY_B_POLICIES;
    if (activeTab === 'C') base = CATEGORY_C_POLICIES;

    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
    );
  }, [activeTab, search]);

  return (
    <PageShell
      title="Securiq Legal & Governance Centre"
      subtitle="Complete library of 31 public legal, customer contractual, and internal security governance policies—aligned with Securiq's actual architecture and Indian, EU/UK, and US regulatory research."
      onPrimaryCta={() => onNavigate('company-contact')}
      primaryCtaLabel="Contact Privacy & Legal"
      secondaryCtaLabel="Security & Trust"
      onSecondaryCta={() => onNavigate('company-security')}
    >
      {/* Tabs & Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="tablist" aria-label="Legal policy categories">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid rgba(15, 23, 42, 0.12)',
                background: activeTab === tab.id ? '#0f172a' : '#ffffff',
                color: activeTab === tab.id ? '#ffffff' : '#475569',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab !== 'matrix' && (
          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="search"
              aria-label="Search legal policies"
              placeholder="Search policies (e.g., LEG-01, DPA)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: '8px',
                border: '1px solid rgba(15, 23, 42, 0.14)',
                background: '#ffffff',
                fontSize: '0.86rem',
                color: '#0f172a',
              }}
            />
          </div>
        )}
      </div>

      {activeTab === 'matrix' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div>
            <h2 className="ps-section-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Scale size={20} /> Regulatory Applicability Matrix (Research Date: 2026-12-13)
            </h2>
            <div className="ps-table-wrap">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>Jurisdiction &amp; Law</th>
                    <th>Applicability</th>
                    <th>Timeline &amp; Thresholds</th>
                    <th>Key Obligations &amp; Securiq Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {REGULATORY_MATRIX.map((row) => (
                    <tr key={row.jurisdiction}>
                      <td><strong>{row.jurisdiction}</strong></td>
                      <td>{row.applicability}</td>
                      <td>{row.timeline}</td>
                      <td>
                        <div>{row.obligations}</div>
                        <div style={{ marginTop: '6px', fontSize: '0.82rem', color: '#475569' }}>
                          <strong>Securiq Note:</strong> {row.securiqNotes}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 className="ps-section-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={20} /> Identified Operational Information Gaps
            </h2>
            <div className="ps-grid-2">
              {OPERATIONAL_INFORMATION_GAPS.map((item) => (
                <div key={item.area} className="ps-card">
                  <h3 className="ps-card-title">{item.area}</h3>
                  <p className="ps-card-text"><strong>Gap:</strong> {item.gap}</p>
                  <p className="ps-card-text"><strong>Impact:</strong> {item.impact}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="ps-grid-2">
          {filteredPolicies.map((policy) => (
            <a
              key={policy.id}
              href={`/legal/${policy.slug}`}
              className="ps-card no-underline"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('legal-document', { slug: policy.slug });
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileText size={14} color="#0284c7" />
                  {policy.id} · v{policy.version}
                </span>
                <span>{policy.lastReviewed}</span>
              </div>
              <h2 className="ps-card-title">{policy.title}</h2>
              <p className="ps-card-text">{policy.summary}</p>
              <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a' }}>
                <span>Read policy</span>
                <ArrowRight size={14} />
              </div>
            </a>
          ))}
        </div>
      )}

      <div className="ps-cta-band">
        <div>
          <h2>Need a signed DPA or vendor review package?</h2>
          <p>Reach out to our team via Contact or request Early Access onboarding.</p>
        </div>
        <button type="button" className="ps-cta-band-btn" onClick={onOpenModal}>
          <span>Get Early Access</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </PageShell>
  );
}
