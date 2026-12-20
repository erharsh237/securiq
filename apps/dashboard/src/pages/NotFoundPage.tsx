import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import '../pages/Dashboard.css';

export default function NotFoundPage() {
  return (
    <div className="sq-page-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <section className="sq-card" style={{ maxWidth: '480px', textAlign: 'center' }}>
        <AlertTriangle size={36} color="#fb923c" style={{ margin: '0 auto 0.75rem' }} />
        <h1>404 — Page Not Found</h1>
        <p className="sq-muted" style={{ margin: '0.5rem 0 1.25rem' }}>
          The page or Trust Link you requested does not exist, may have expired, or has been unpublished.
        </p>
        <div className="sq-row" style={{ gap: '0.75rem', justifyContent: 'center' }}>
          <Link to="/dashboard" className="sq-btn-primary">
            Go to Overview
          </Link>
          <Link to="/login" className="sq-btn-ghost">
            Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
