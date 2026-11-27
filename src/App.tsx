import React from 'react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DominoPage } from './pages/DominoPage';
import { EvidenceLabPage } from './pages/EvidenceLabPage';
import { LandingPage } from './pages/LandingPage';
import { LegalPage } from './pages/LegalPage';
import { MapPage } from './pages/MapPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { OptimizerPage } from './pages/OptimizerPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { SimulatorPage } from './pages/SimulatorPage';

const AppRouter: React.FC = () => {
  const { route } = useApp();

  if (route === 'landing') {
    return <LandingPage />;
  }
  if (route === 'auth') {
    return <AuthPage />;
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'map' && <MapPage />}
      {route === 'report' && <ReportIssuePage />}
      {route === 'evidence' && <EvidenceLabPage />}
      {route === 'domino' && <DominoPage />}
      {route === 'optimizer' && <OptimizerPage />}
      {route === 'simulator' && <SimulatorPage />}
      {route === 'analytics' && <AnalyticsPage />}
      {route === 'my-reports' && <MyReportsPage />}
      {route === 'profile' && <ProfilePage />}
      {route === 'admin' && <AdminPage />}
      {route === 'methodology' && <MethodologyPage />}
      {route === 'legal' && <LegalPage />}
    </AppShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
