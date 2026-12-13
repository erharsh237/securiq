import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import PageShell from '../../components/PageShell';
import { findPolicyByIdOrSlug } from '../../data/policies';

export default function LegalDocumentPage({ slug, onNavigate }) {
  const policy = findPolicyByIdOrSlug(slug);

  if (!policy) {
    return (
      <PageShell
        title="Policy Not Found"
        subtitle="The requested policy document could not be located."
        primaryCtaLabel="Back to Legal Centre"
        onPrimaryCta={() => onNavigate('legal-center')}
      />
    );
  }

  return (
    <PageShell
      title={`${policy.id}: ${policy.title}`}
      subtitle={policy.summary}
      primaryCtaLabel="Back to Legal Centre"
      onPrimaryCta={() => onNavigate('legal-center')}
      secondaryCtaLabel="Contact Privacy & Legal"
      onSecondaryCta={() => onNavigate('company-contact')}
    >
      <div style={{ marginTop: '-16px' }}>
        <button
          type="button"
          onClick={() => onNavigate('legal-center')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'transparent',
            border: 'none',
            color: '#475569',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <ArrowLeft size={15} />
          <span>All 31 Policies</span>
        </button>
      </div>

      {/* Document Control Metadata */}
      <div className="ps-table-wrap">
        <table className="ps-table">
          <tbody>
            <tr>
              <th>Document ID</th>
              <td>{policy.id}</td>
              <th>Version</th>
              <td>v{policy.version}</td>
            </tr>
            <tr>
              <th>Category</th>
              <td>{policy.category}</td>
              <th>Status</th>
              <td>{policy.status}</td>
            </tr>
            <tr>
              <th>Effective Date</th>
              <td>{policy.effectiveDate}</td>
              <th>Last Reviewed</th>
              <td>{policy.lastReviewed}</td>
            </tr>
            <tr>
              <th>Owner</th>
              <td colSpan={3}>{policy.owner}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Purpose, Scope & Definitions */}
      <div className="ps-card" style={{ gap: '16px' }}>
        <div>
          <h2 className="ps-card-title" style={{ marginBottom: '6px' }}>Purpose</h2>
          <p className="ps-card-text">{policy.purpose}</p>
        </div>
        <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
          <h2 className="ps-card-title" style={{ marginBottom: '6px' }}>Scope</h2>
          <p className="ps-card-text">{policy.scope}</p>
        </div>
        {policy.definitions && policy.definitions.length > 0 && (
          <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
            <h2 className="ps-card-title" style={{ marginBottom: '8px' }}>Key Definitions</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px', fontSize: '0.9rem', color: '#475569' }}>
              {policy.definitions.map((d) => (
                <li key={d.term}>
                  <strong style={{ color: '#0f172a' }}>{d.term}:</strong> {d.def}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Detailed Provisions */}
      <div className="ps-card" style={{ gap: '20px' }}>
        {policy.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="ps-card-title" style={{ fontSize: '1.12rem', marginBottom: '6px' }}>{sec.heading}</h2>
            <p className="ps-card-text">{sec.body}</p>
          </section>
        ))}

        <section style={{ paddingTop: '14px', borderTop: '1px solid rgba(15, 23, 42, 0.08)' }}>
          <h2 className="ps-card-title" style={{ fontSize: '1.05rem', marginBottom: '6px' }}>Responsibilities &amp; Escalation</h2>
          <p className="ps-card-text">{policy.responsibilities}</p>
        </section>
      </div>

      {/* Related Policies & Revision History */}
      <div className="ps-grid-2">
        <div className="ps-card">
          <h2 className="ps-card-title">Related Policies</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {policy.relatedPolicies.map((relId) => {
              const target = findPolicyByIdOrSlug(relId);
              if (!target) {
                return (
                  <span key={relId} style={{ fontSize: '0.82rem', color: '#64748b' }}>{relId}</span>
                );
              }
              return (
                <button
                  key={relId}
                  type="button"
                  className="page-shell-btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                  onClick={() => onNavigate('legal-document', { slug: target.slug })}
                >
                  <span>{target.id}: {target.title}</span>
                  <ArrowRight size={13} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="ps-card">
          <h2 className="ps-card-title">Revision History</h2>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.88rem', color: '#475569' }}>
            {policy.revisionHistory.map((rev) => (
              <li key={rev.version}>
                <strong>v{rev.version}</strong> ({rev.date}): {rev.note}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PageShell>
  );
}
