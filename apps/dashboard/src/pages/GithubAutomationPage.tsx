import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GitPullRequest, Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import WorkspaceNav from '../components/WorkspaceNav';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

interface GuardIssue {
  ruleId: string;
  severity: string;
  line: number;
  title: string;
  suggestion: string;
}

const SAMPLE_TF = `resource "aws_security_group_rule" "allow_db" {
  type        = "ingress"
  from_port   = 5432
  to_port     = 5432
  protocol    = "tcp"
  cidr_blocks = ["0.0.0.0/0"]
}`;

export default function GithubAutomationPage() {
  const { accessToken, activeOrg } = useAuth();
  const planTier = activeOrg?.plan_tier || 'free';
  const locked = planTier !== 'scale';

  const [hcl, setHcl] = useState(SAMPLE_TF);
  const [issues, setIssues] = useState<GuardIssue[] | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!accessToken || !activeOrg) return;
    setChecking(true);
    setError('');
    try {
      const res = await apiRequest<{ passed: boolean; issues: GuardIssue[] }>(
        '/api/fix/analyze-terraform',
        {
          method: 'POST',
          token: accessToken,
          orgId: activeOrg.id,
          body: { hcl },
        }
      );
      setPassed(res.passed);
      setIssues(res.issues || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Terraform check failed.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="sq-page-shell">
      <WorkspaceNav />
      <main className="sq-main">
        <div className="sq-page-head">
          <h1>GitHub Terraform Automation &amp; Pre-Deploy Guard</h1>
          <p className="sq-muted">
            Catch Terraform misconfigurations before they hit AWS, and generate reviewable PR patches without mutating AWS directly.
          </p>
        </div>

        {locked && (
          <div className="sq-alert sq-alert-warn">
            <Lock size={16} />
            <span>GitHub PR auto-fixes are available on Scale ($399/mo).</span>
            <Link to="/billing" className="sq-btn-primary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>
              Upgrade to Scale
            </Link>
          </div>
        )}

        <section className="sq-card">
          <h2><GitPullRequest size={18} /> Pre-Deploy Terraform PR Guard</h2>
          <p className="sq-muted">
            Paste a Terraform `.tf` snippet or PR diff to run Securiq&apos;s pre-deploy check before merging.
          </p>
          <textarea
            className="sq-input sq-mono"
            rows={8}
            value={hcl}
            onChange={(e) => setHcl(e.target.value)}
            style={{ width: '100%', marginTop: '0.75rem' }}
          />
          <div style={{ marginTop: '0.75rem' }}>
            <button type="button" className="sq-btn-primary" onClick={handleAnalyze} disabled={checking}>
              {checking ? 'Scanning Terraform...' : 'Run Pre-Deploy Check'}
            </button>
          </div>

          {error && <p style={{ color: '#f87171', marginTop: '0.75rem' }}>{error}</p>}

          {passed === true && (
            <div className="sq-alert sq-alert-success" style={{ marginTop: '1rem' }}>
              <CheckCircle2 size={16} />
              <span>Passed — no Securiq Top 10 Terraform misconfigurations detected.</span>
            </div>
          )}

          {issues && issues.length > 0 && (
            <div className="sq-form-stack" style={{ marginTop: '1rem' }}>
              {issues.map((issue, idx) => (
                <div key={`${issue.ruleId}-${idx}`} className="sq-alert sq-alert-error" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="sq-row" style={{ gap: '0.5rem' }}>
                    <ShieldAlert size={15} />
                    <strong>[{issue.ruleId} · {issue.severity}] Line {issue.line}: {issue.title}</strong>
                  </div>
                  <div className="sq-muted" style={{ fontSize: '0.85rem' }}>
                    Fix: {issue.suggestion}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
