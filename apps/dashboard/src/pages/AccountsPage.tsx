import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Eye, EyeOff, Trash2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface AwsAccountRow {
  id: string;
  aws_account_id: string | null;
  alias: string;
  role_arn: string;
  status: string;
  last_scanned_at: string | null;
}

function maskAccountId(id: string | null): string {
  if (!id || id.length < 4) return '••••••••••••';
  return `••••••••${id.slice(-4)}`;
}

export default function AccountsPage() {
  const { accessToken, activeOrg } = useAuth();
  const [accounts, setAccounts] = useState<AwsAccountRow[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');

  const loadAccounts = async () => {
    if (!accessToken || !activeOrg) return;
    try {
      const res = await apiRequest<{ accounts: AwsAccountRow[] }>('/api/aws/accounts', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setAccounts(res.accounts || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load AWS accounts.');
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [accessToken, activeOrg?.id]);

  const handleDisconnect = async (id: string) => {
    if (!accessToken || !activeOrg) return;
    try {
      await apiRequest(`/api/aws/accounts/${id}`, {
        method: 'DELETE',
        token: accessToken,
        orgId: activeOrg.id,
      });
      await loadAccounts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to disconnect account.');
    }
  };

  const planTier = activeOrg?.plan_tier || 'free';
  const limitLabel = planTier === 'free' ? '1' : planTier === 'seed' ? '3' : 'Unlimited';

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head sq-page-head-row">
          <div>
            <h1>AWS Accounts</h1>
            <p className="sq-muted">
              Connected: {accounts.length} / {limitLabel} ({planTier.toUpperCase()} plan)
            </p>
          </div>
          <Link to="/connect" className="sq-btn-primary">
            <Cloud size={15} />
            <span>Connect AWS Account</span>
          </Link>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <section className="sq-card">
          {accounts.length === 0 ? (
            <p className="sq-muted">No AWS accounts connected yet.</p>
          ) : (
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Alias</th>
                    <th>Account ID</th>
                    <th>Status</th>
                    <th>Last Scanned</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((acct) => {
                    const shown = Boolean(revealedIds[acct.id]);
                    return (
                      <tr key={acct.id}>
                        <td>{acct.alias}</td>
                        <td className="sq-mono">
                          <span style={{ marginRight: '8px' }}>
                            {shown ? acct.aws_account_id || 'Pending' : maskAccountId(acct.aws_account_id)}
                          </span>
                          <button
                            type="button"
                            className="sq-copy-btn"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [acct.id]: !prev[acct.id] }))
                            }
                            aria-label="Toggle AWS Account ID visibility"
                          >
                            {shown ? <EyeOff size={12} /> : <Eye size={12} />}
                          </button>
                        </td>
                        <td>{acct.status}</td>
                        <td className="sq-muted">
                          {acct.last_scanned_at
                            ? new Date(acct.last_scanned_at).toLocaleString()
                            : 'Never'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sq-btn-ghost"
                            onClick={() => handleDisconnect(acct.id)}
                          >
                            <Trash2 size={13} />
                            <span>Disconnect</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
