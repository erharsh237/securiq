import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Lock, Copy, Check, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function TrustCenterPage() {
  const { accessToken, activeOrg } = useAuth();
  const [published, setPublished] = useState(false);
  const [directoryListed, setDirectoryListed] = useState(false);
  const [slug, setSlug] = useState(activeOrg?.slug || '');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const planTier = activeOrg?.plan_tier || 'free';
  const locked = planTier !== 'scale';

  useEffect(() => {
    if (!accessToken || !activeOrg) return;
    apiRequest<{ trustPageEnabled: boolean; trustDirectoryListed: boolean; slug: string }>(
      '/api/organizations/settings',
      {
        token: accessToken,
        orgId: activeOrg.id,
      }
    )
      .then((res) => {
        setPublished(res.trustPageEnabled);
        setDirectoryListed(res.trustDirectoryListed);
        setSlug(res.slug || activeOrg.slug);
      })
      .catch(() => undefined);
  }, [accessToken, activeOrg?.id]);

  const handleToggle = async () => {
    if (!accessToken || !activeOrg) return;
    setError('');
    try {
      const res = await apiRequest<{ trustPageEnabled: boolean; trustDirectoryListed: boolean }>(
        '/api/organizations/settings',
        {
          method: 'PATCH',
          token: accessToken,
          orgId: activeOrg.id,
          body: { trustPageEnabled: !published },
        }
      );
      setPublished(res.trustPageEnabled);
      setDirectoryListed(res.trustDirectoryListed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update Trust Center status.');
    }
  };

  const handleToggleDirectory = async () => {
    if (!accessToken || !activeOrg) return;
    setError('');
    try {
      const res = await apiRequest<{ trustDirectoryListed: boolean }>('/api/organizations/settings', {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { trustDirectoryListed: !directoryListed },
      });
      setDirectoryListed(res.trustDirectoryListed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update directory opt-in.');
    }
  };

  const publicUrl = `${window.location.origin}/trust/${slug}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Hosted Trust Center</h1>
          <p className="sq-muted">
            Share live security posture and control status with enterprise buyers without exposing AWS account IDs or raw resource ARNs.
          </p>
        </div>

        {locked && (
          <div className="sq-alert sq-alert-warn">
            <Lock size={16} />
            <span>Hosted Trust Center &amp; shareable Trust Link require Scale ($399/mo).</span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Upgrade to Scale
            </Link>
          </div>
        )}

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <section className="sq-card">
          <h2><Globe size={18} /> Public Trust Link Controls</h2>
          <p className="sq-muted">Status: {published ? 'Published' : 'Unpublished (Private)'}</p>
          <div className="sq-ext-row" style={{ marginTop: '0.75rem' }}>
            <code className="sq-mono">{publicUrl}</code>
            <button type="button" className="sq-copy-btn" onClick={handleCopy} disabled={locked}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
          <div className="sq-row" style={{ gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
            <button type="button" className="sq-btn-primary" disabled={locked} onClick={handleToggle}>
              {published ? 'Unpublish Trust Page' : 'Publish Trust Page'}
            </button>
            <button
              type="button"
              className="sq-btn-ghost"
              disabled={locked || !published}
              onClick={handleToggleDirectory}
            >
              {directoryListed ? 'Listed in Public Directory (Click to Hide)' : 'Show in Public Directory'}
            </button>
            <Link to={`/trust/${slug}`} className="sq-btn-ghost">
              Preview Public View
            </Link>
            <Link to="/trust" className="sq-btn-ghost">
              View Public Directory
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
