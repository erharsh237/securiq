import { useEffect, useState } from 'react';
import { Server, RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface CloudAssetRow {
  id: string;
  aws_account_id: string;
  provider: string;
  region: string;
  resource_type: string;
  resource_id: string;
  resource_name: string | null;
  exposure_status: string;
  last_observed_at: string;
}

interface AssetRelationshipRow {
  id: string;
  relationship_type: string;
  confidence: string;
}

export default function AssetsPage() {
  const { accessToken, activeOrg } = useAuth();
  const [assets, setAssets] = useState<CloudAssetRow[]>([]);
  const [relationships, setRelationships] = useState<AssetRelationshipRow[]>([]);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState(false);
  const [error, setError] = useState('');

  const loadAssets = async () => {
    if (!accessToken || !activeOrg) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = filterType ? `?resourceType=${encodeURIComponent(filterType)}` : '';
      const res = await apiRequest<{
        assets: CloudAssetRow[];
        relationships: AssetRelationshipRow[];
      }>(`/api/assets${qs}`, { token: accessToken, orgId: activeOrg.id });
      setAssets(res.assets || []);
      setRelationships(res.relationships || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load cloud assets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, [accessToken, activeOrg?.id, filterType]);

  const handleReconcile = async () => {
    if (!accessToken || !activeOrg) return;
    setReconciling(true);
    try {
      const accts = await apiRequest<{ accounts: Array<{ id: string }> }>('/api/aws/accounts', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      if (accts.accounts?.[0]?.id) {
        await apiRequest('/api/monitoring/reconcile', {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
          body: { awsAccountId: accts.accounts[0].id },
        });
      }
      await loadAssets();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Inventory reconciliation failed.');
    } finally {
      setReconciling(false);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head sq-page-head-row">
          <div>
            <h1>Cloud Resource Inventory</h1>
            <p className="sq-muted">
              Normalized AWS assets ({assets.length}) and verified resource relationships ({relationships.length}).
            </p>
          </div>
          <div className="sq-row" style={{ gap: '0.75rem' }}>
            <select
              className="sq-input"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              aria-label="Filter by resource type"
            >
              <option value="">All Resource Types</option>
              <option value="AWS::IAM::User">IAM Users</option>
              <option value="AWS::S3::Bucket">S3 Buckets</option>
              <option value="AWS::EC2::SecurityGroup">EC2 Security Groups</option>
              <option value="AWS::RDS::DBInstance">RDS Instances</option>
              <option value="AWS::CloudTrail::Trail">CloudTrail Trails</option>
            </select>
            <button
              type="button"
              className="sq-btn-primary"
              onClick={handleReconcile}
              disabled={reconciling}
            >
              <RefreshCw size={14} />
              <span>{reconciling ? 'Reconciling...' : 'Reconcile Inventory'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <section className="sq-card">
          {loading ? (
            <p className="sq-muted">Loading normalized cloud assets...</p>
          ) : assets.length === 0 ? (
            <p className="sq-muted">
              No persisted assets yet. Connect an AWS account and click Reconcile Inventory to discover resources.
            </p>
          ) : (
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Resource</th>
                    <th>Type</th>
                    <th>Region</th>
                    <th>Exposure</th>
                    <th>Last Observed</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <div className="sq-row" style={{ gap: '0.5rem' }}>
                          <Server size={14} />
                          <div>
                            <div>{asset.resource_name || asset.resource_id}</div>
                            <div className="sq-mono sq-muted" style={{ fontSize: '0.75rem' }}>
                              {asset.resource_id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="sq-mono">{asset.resource_type}</td>
                      <td>{asset.region}</td>
                      <td>
                        <span className={`sq-badge ${asset.exposure_status === 'public' ? 'sq-badge-critical' : 'sq-badge-pass'}`}>
                          {asset.exposure_status.toUpperCase()}
                        </span>
                      </td>
                      <td className="sq-muted">{new Date(asset.last_observed_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
