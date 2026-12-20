import { createContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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
import NotFoundPage from './pages/NotFoundPage';
import OfflineBanner from './components/OfflineBanner';
import { AuthProvider } from './context/AuthContext';
import './App.css';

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
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/connect" element={<ConnectPage />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/accounts" element={<AccountsPage />} />
              <Route path="/findings" element={<FindingsPage />} />
              <Route path="/scans" element={<ScansPage />} />
              <Route path="/assets" element={<AssetsPage />} />
              <Route path="/monitoring" element={<MonitoringPage />} />
              <Route path="/activity" element={<ActivityPage />} />
              <Route path="/reports" element={<ReportPage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/integrations/slack" element={<SlackIntegrationPage />} />
              <Route path="/integrations/api" element={<ApiWebhooksPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/integrations/github" element={<GithubAutomationPage />} />
              <Route path="/trust-center" element={<TrustCenterPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/billing" element={<BillingPage />} />
              <Route path="/scan" element={<WebsiteAuditPage />} />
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
