import { useEffect, useState } from 'react';
import { AlertCircle, Trash2, Users } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface MemberRow {
  id: string;
  userId: string;
  email: string;
  fullName: string | null;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  isCurrentUser: boolean;
}

export default function TeamPage() {
  const { accessToken, activeOrg } = useAuth();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const isAdmin = activeOrg?.role === 'owner' || activeOrg?.role === 'admin';

  const loadMembers = async () => {
    if (!accessToken || !activeOrg) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ members: MemberRow[] }>('/api/organizations/members', {
        token: accessToken,
        orgId: activeOrg.id,
      });
      setMembers(res.members || []);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load team members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, [accessToken, activeOrg?.id]);

  const handleRoleChange = async (userId: string, role: 'admin' | 'member') => {
    if (!accessToken || !activeOrg) return;
    setStatusMsg('');
    setError('');
    try {
      await apiRequest(`/api/organizations/members/${userId}`, {
        method: 'PATCH',
        token: accessToken,
        orgId: activeOrg.id,
        body: { role },
      });
      setStatusMsg('Member role updated.');
      await loadMembers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update role.');
    }
  };

  const handleRemove = async (userId: string, email: string) => {
    if (!accessToken || !activeOrg) return;
    if (!window.confirm(`Remove ${email} from ${activeOrg.name}?`)) return;
    setStatusMsg('');
    setError('');
    try {
      await apiRequest(`/api/organizations/members/${userId}`, {
        method: 'DELETE',
        token: accessToken,
        orgId: activeOrg.id,
      });
      setStatusMsg(`${email} removed from workspace.`);
      await loadMembers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove member.');
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-dash-header">
          <div>
            <h1>Team &amp; Access</h1>
            <p className="sq-muted">
              Manage workspace members and role-based access control for {activeOrg?.name || 'your organization'}.
            </p>
          </div>
          <span className="sq-plan-badge">{members.length} MEMBER{members.length === 1 ? '' : 'S'}</span>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {statusMsg && (
          <div className="sq-alert sq-alert-success">
            <span>{statusMsg}</span>
          </div>
        )}

        <section className="sq-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} />
            <span>Organization Members</span>
          </h2>
          {loading ? (
            <p className="sq-muted">Loading members…</p>
          ) : members.length === 0 ? (
            <p className="sq-muted">No members found.</p>
          ) : (
            <div className="sq-table-wrap">
              <table className="sq-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#e6f1ff' }}>
                          {m.fullName || m.email} {m.isCurrentUser ? '(You)' : ''}
                        </div>
                        <div className="sq-muted sq-small">{m.email}</div>
                      </td>
                      <td>
                        {isAdmin && m.role !== 'owner' ? (
                          <select
                            className="sq-select"
                            style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.userId, e.target.value as 'admin' | 'member')}
                          >
                            <option value="admin">Admin</option>
                            <option value="member">Member</option>
                          </select>
                        ) : (
                          <span className="sq-plan-badge">{m.role.toUpperCase()}</span>
                        )}
                      </td>
                      <td className="sq-muted sq-small">{new Date(m.joinedAt).toLocaleDateString()}</td>
                      <td>
                        {isAdmin && m.role !== 'owner' && !m.isCurrentUser ? (
                          <button
                            type="button"
                            className="sq-btn-ghost"
                            style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#fca5a5' }}
                            onClick={() => handleRemove(m.userId, m.email)}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        ) : (
                          <span className="sq-muted sq-small">—</span>
                        )}
                      </td>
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
