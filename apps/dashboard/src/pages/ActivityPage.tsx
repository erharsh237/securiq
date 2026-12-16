import { useEffect, useState } from 'react';
import { History, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface AuditRow {
  id: string;
  action: string;
  resource_type: string;
  created_at: string;
}

interface FindingEventRow {
  id: string;
  event_type: string;
  previous_state: string | null;
  new_state: string | null;
  actor_type: string;
  created_at: string;
}

export default function ActivityPage() {
  const { accessToken, activeOrg } = useAuth();
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [findingEvents, setFindingEvents] = useState<FindingEventRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken || !activeOrg) return;
    apiRequest<{ auditLogs: AuditRow[]; findingEvents: FindingEventRow[] }>('/api/activity', {
      token: accessToken,
      orgId: activeOrg.id,
    })
      .then((res) => {
        setAuditLogs(res.auditLogs || []);
        setFindingEvents(res.findingEvents || []);
        setError('');
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load activity.'));
  }, [accessToken, activeOrg?.id]);

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>Security Activity &amp; Audit Trail</h1>
          <p className="sq-muted">
            Tenant-isolated timeline of monitoring reconciliations, finding lifecycle transitions, and verification checks.
          </p>
        </div>

        {error && (
          <div className="sq-alert sq-alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="sq-connect-grid">
          <section className="sq-card">
            <h2><History size={18} /> Audit Logs</h2>
            {auditLogs.length === 0 ? (
              <p className="sq-muted">No audit activity recorded yet.</p>
            ) : (
              <div className="sq-table-wrap">
                <table className="sq-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Resource</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="sq-mono">{log.action}</td>
                        <td>{log.resource_type}</td>
                        <td className="sq-muted">{new Date(log.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="sq-card">
            <h2>Finding Lifecycle Transitions</h2>
            {findingEvents.length === 0 ? (
              <p className="sq-muted">No finding lifecycle transitions recorded yet.</p>
            ) : (
              <div className="sq-table-wrap">
                <table className="sq-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Transition</th>
                      <th>Actor</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {findingEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="sq-mono">{ev.event_type}</td>
                        <td>{ev.previous_state ? `${ev.previous_state} → ${ev.new_state}` : ev.new_state}</td>
                        <td>{ev.actor_type}</td>
                        <td className="sq-muted">{new Date(ev.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
