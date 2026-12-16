import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Lock } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import FindingsTable, { type FindingItem } from '../components/FindingsTable';
import FixDrawer from '../components/FixDrawer';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface FindingsApiResponse {
  planTier: 'free' | 'seed' | 'scale';
  lockedCount: number;
  criticalBlockers: FindingItem[];
  complianceGaps: FindingItem[];
  passingControls: FindingItem[];
}

export default function FindingsPage() {
  const { accessToken, activeOrg } = useAuth();
  const [data, setData] = useState<FindingsApiResponse | null>(null);
  const [severityFilter, setSeverityFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);
  const [error, setError] = useState('');

  const loadFindings = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const res = await apiRequest<FindingsApiResponse>('/api/findings', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load findings.');
    }
  };

  useEffect(() => {
    loadFindings();
  }, [accessToken, activeOrg?.id]);

  const allItems = useMemo(() => {
    if (!data) return [];
    const combined = [
      ...(data.criticalBlockers || []),
      ...(data.complianceGaps || []),
      ...(data.passingControls || []),
    ];
    return combined.filter((item) => {
      if (severityFilter && item.severity !== severityFilter) return false;
      if (serviceFilter && item.service !== serviceFilter) return false;
      if (statusFilter && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.ruleId} ${item.title} ${item.resourceArn} ${item.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, severityFilter, serviceFilter, statusFilter, search]);

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Security Findings</h1>
          <p className="sq-muted">
            Deterministic Seed Top 10 AWS checks. Click any unlocked finding to inspect remediation &amp; Verify Fix.
          </p>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {data && data.lockedCount > 0 && (
          <div className="sq-alert sq-alert-warn">
            <Lock size={16} />
            <span>
              Free plan unlocks your top 3 failing findings. {data.lockedCount} additional finding(s) require Seed ($149/mo).
            </span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Upgrade to Seed
            </Link>
          </div>
        )}

        <section className="sq-card">
          <div className="sq-row" style={{ gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <input
              type="text"
              className="sq-input"
              style={{ maxWidth: '240px' }}
              placeholder="Search rule, resource, region..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="sq-input" style={{ maxWidth: '160px' }} value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="">All Severities</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
            </select>
            <select className="sq-input" style={{ maxWidth: '160px' }} value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)}>
              <option value="">All Services</option>
              <option value="IAM">IAM</option>
              <option value="S3">S3</option>
              <option value="EC2">EC2</option>
              <option value="RDS">RDS</option>
              <option value="CloudTrail">CloudTrail</option>
            </select>
            <select className="sq-input" style={{ maxWidth: '150px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="FAIL">FAIL</option>
              <option value="PASS">PASS</option>
            </select>
          </div>

          <FindingsTable
            items={allItems}
            emptyText="No findings match your filters."
            onSelectFinding={(item) => setSelectedFinding(item)}
          />
        </section>
      </main>

      <FixDrawer
        finding={selectedFinding}
        accessToken={accessToken}
        orgId={activeOrg?.id || null}
        onClose={() => setSelectedFinding(null)}
        onVerified={loadFindings}
      />
    </div>
  );
}
