import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import './Dashboard.css';

interface DirectoryCompany {
  name: string;
  slug: string;
  updated_at: string;
}

export default function TrustDirectoryPage() {
  const [companies, setCompanies] = useState<DirectoryCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ companies: DirectoryCompany[] }>('/api/report/public-directory')
      .then((res) => {
        setCompanies(res.companies || []);
        setError('');
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Unable to load Trust Directory.')
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="sq-page-shell">
      <header className="sq-topbar">
        <div className="sq-brand">
          <ShieldCheck size={20} />
          <span>SECURIQ TRUST DIRECTORY</span>
        </div>
        <nav className="sq-nav">
          <a href="https://securiq.co" className="sq-nav-link">
            securiq.co
          </a>
        </nav>
      </header>

      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Verified Organization Trust Pages</h1>
          <p className="sq-muted">
            Public directory of organizations that opted in to share their Securiq security posture summary.
          </p>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <section className="sq-card">
          {loading ? (
            <p className="sq-muted">Loading public Trust Directory...</p>
          ) : companies.length === 0 ? (
            <p className="sq-muted">No organizations have opted into the public directory yet.</p>
          ) : (
            <div className="sq-stats-grid">
              {companies.map((c) => (
                <Link
                  key={c.slug}
                  to={`/trust/${c.slug}`}
                  className="sq-ext-box"
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="sq-page-head-row">
                    <strong>{c.name}</strong>
                    <ExternalLink size={14} />
                  </div>
                  <div className="sq-mono sq-muted" style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
                    trust.securiq.co/{c.slug}
                  </div>
                  <div className="sq-muted" style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
                    Updated {new Date(c.updated_at).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
