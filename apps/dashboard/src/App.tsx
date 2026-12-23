import { createContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import Login from './Login';
import OnboardingPage from './pages/OnboardingPage';
import ConnectPage from './pages/ConnectPage';
import Dashboard from './pages/Dashboard';
import AccountsPage from './pages/AccountsPage';
import FindingsPage from './pages/FindingsPage';
import ScansPage from './pages/ScansPage';
import AssetsPage from './pages/AssetsPage';
import MonitoringPage from './pages/MonitoringPage';
import ActivityPage from './pages/ActivityPage';
import SlackIntegrationPage from './pages/SlackIntegrationPage';
import ApiWebhooksPage from './pages/ApiWebhooksPage';
import NotificationsPage from './pages/NotificationsPage';
import GithubAutomationPage from './pages/GithubAutomationPage';
import TrustCenterPage from './pages/TrustCenterPage';
import SettingsPage from './pages/SettingsPage';
import BillingPage from './pages/BillingPage';
import WebsiteAuditPage from './pages/WebsiteAuditPage';
import TrustDirectoryPage from './pages/TrustDirectoryPage';
import ReportPage from './pages/ReportPage';
import RecommendationsPage from './pages/RecommendationsPage';
import TeamPage from './pages/TeamPage';
import NotFoundPage from './pages/NotFoundPage';
import OfflineBanner from './components/OfflineBanner';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

function RequireAuth({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  const { accountId } = useParams();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#71717a', fontSize: '0.875rem', fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
        Loading…
      </div>
    );
  }
  if (!user) {
    const intended = `${location.pathname}${location.search}`;
    const safeIntended = intended.startsWith('/') && !intended.startsWith('//') && intended !== '/login'
      ? `?returnTo=${encodeURIComponent(intended)}`
      : '';
    return <Navigate to={`/login${safeIntended}`} replace />;
  }
  // If user tries to visit another user's accountId in the URL, force them back to their own dashboard
  if (accountId && accountId !== user.id) {
    return <Navigate to={`/u/${user.id}/dashboard`} replace />;
  }
  // Ensure every protected route displays the user's unique account ID in the URL
  if (!accountId && location.pathname !== '/onboarding') {
    return <Navigate to={`/u/${user.id}${location.pathname}${location.search}`} replace />;
  }
  return children;
}

interface ThemeContextValue {
  theme: string;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => {},
});

function App() {
  const [theme, setTheme] = useState('dark');

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <AuthProvider>
        <Router>
          <div className={`app ${theme}`}>
            <OfflineBanner />
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login mode="login" />} />
              <Route path="/signup" element={<Navigate to="/login" replace />} />
              <Route path="/forgot-password" element={<Login mode="forgot" />} />
              <Route path="/reset-password" element={<Login mode="reset" />} />
              <Route path="/u/:accountId/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
              <Route path="/u/:accountId/connect" element={<RequireAuth><ConnectPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/findings" element={<RequireAuth><FindingsPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/accounts" element={<RequireAuth><AccountsPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/recommendations" element={<RequireAuth><RecommendationsPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/assessments" element={<RequireAuth><ScansPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/events" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/monitoring" element={<RequireAuth><MonitoringPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/webhooks" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/api-keys" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/team" element={<RequireAuth><TeamPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/u/:accountId/dashboard/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
              <Route path="/u/:accountId/accounts" element={<RequireAuth><AccountsPage /></RequireAuth>} />
              <Route path="/u/:accountId/findings" element={<RequireAuth><FindingsPage /></RequireAuth>} />
              <Route path="/u/:accountId/scans" element={<RequireAuth><ScansPage /></RequireAuth>} />
              <Route path="/u/:accountId/assets" element={<RequireAuth><AssetsPage /></RequireAuth>} />
              <Route path="/u/:accountId/monitoring" element={<RequireAuth><MonitoringPage /></RequireAuth>} />
              <Route path="/u/:accountId/activity" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="/u/:accountId/reports" element={<RequireAuth><ReportPage /></RequireAuth>} />
              <Route path="/u/:accountId/report" element={<RequireAuth><ReportPage /></RequireAuth>} />
              <Route path="/u/:accountId/integrations/slack" element={<RequireAuth><SlackIntegrationPage /></RequireAuth>} />
              <Route path="/u/:accountId/integrations/api" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/u/:accountId/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              <Route path="/u/:accountId/integrations/github" element={<RequireAuth><GithubAutomationPage /></RequireAuth>} />
              <Route path="/u/:accountId/trust-center" element={<RequireAuth><TrustCenterPage /></RequireAuth>} />
              <Route path="/u/:accountId/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
              <Route path="/u/:accountId/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/u/:accountId/scan" element={<RequireAuth><WebsiteAuditPage /></RequireAuth>} />

              <Route path="/dashboard/findings" element={<RequireAuth><FindingsPage /></RequireAuth>} />
              <Route path="/dashboard/accounts" element={<RequireAuth><AccountsPage /></RequireAuth>} />
              <Route path="/dashboard/recommendations" element={<RequireAuth><RecommendationsPage /></RequireAuth>} />
              <Route path="/dashboard/assessments" element={<RequireAuth><ScansPage /></RequireAuth>} />
              <Route path="/dashboard/events" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="/dashboard/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              <Route path="/dashboard/monitoring" element={<RequireAuth><MonitoringPage /></RequireAuth>} />
              <Route path="/dashboard/webhooks" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/dashboard/api-keys" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/dashboard/team" element={<RequireAuth><TeamPage /></RequireAuth>} />
              <Route path="/dashboard/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/dashboard/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />

              <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
              <Route path="/connect" element={<RequireAuth><ConnectPage /></RequireAuth>} />
              <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
              <Route path="/accounts" element={<RequireAuth><AccountsPage /></RequireAuth>} />
              <Route path="/findings" element={<RequireAuth><FindingsPage /></RequireAuth>} />
              <Route path="/scans" element={<RequireAuth><ScansPage /></RequireAuth>} />
              <Route path="/assets" element={<RequireAuth><AssetsPage /></RequireAuth>} />
              <Route path="/monitoring" element={<RequireAuth><MonitoringPage /></RequireAuth>} />
              <Route path="/activity" element={<RequireAuth><ActivityPage /></RequireAuth>} />
              <Route path="/reports" element={<RequireAuth><ReportPage /></RequireAuth>} />
              <Route path="/report" element={<RequireAuth><ReportPage /></RequireAuth>} />
              <Route path="/integrations/slack" element={<RequireAuth><SlackIntegrationPage /></RequireAuth>} />
              <Route path="/integrations/api" element={<RequireAuth><ApiWebhooksPage /></RequireAuth>} />
              <Route path="/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              <Route path="/integrations/github" element={<RequireAuth><GithubAutomationPage /></RequireAuth>} />
              <Route path="/trust-center" element={<RequireAuth><TrustCenterPage /></RequireAuth>} />
              <Route path="/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
              <Route path="/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/scan" element={<RequireAuth><WebsiteAuditPage /></RequireAuth>} />
              <Route path="/website-audit" element={<Navigate to="/scan" replace />} />
              <Route path="/trust" element={<TrustDirectoryPage />} />
              <Route path="/trust/:slug" element={<ReportPage publicMode />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeContext.Provider>
  );
}

export default App;
