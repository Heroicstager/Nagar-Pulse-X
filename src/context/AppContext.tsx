import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AuditLogEntry,
  CityConfig,
  EvidenceAnalysisResult,
  InfrastructureIssue,
  SavedIntervention,
  UnitSystem,
  UserProfile,
  WeatherSnapshot,
} from '../types';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'map'
  | 'report'
  | 'evidence'
  | 'domino'
  | 'optimizer'
  | 'simulator'
  | 'analytics'
  | 'my-reports'
  | 'profile'
  | 'admin'
  | 'methodology'
  | 'legal';

const ROUTE_PATHS: Record<AppRoute, string> = {
  landing: '/',
  auth: '/auth',
  dashboard: '/dashboard',
  map: '/map',
  report: '/report',
  evidence: '/evidence',
  domino: '/domino',
  optimizer: '/optimizer',
  simulator: '/simulator',
  analytics: '/analytics',
  'my-reports': '/my-reports',
  profile: '/profile',
  admin: '/admin',
  methodology: '/methodology',
  legal: '/legal',
};

function pathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(ROUTE_PATHS) as Array<[AppRoute, string]>).find(
    ([, path]) => path === clean
  );
  return match ? match[0] : 'landing';
}

export interface InAppNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, options?: { issueId?: string }) => void;
  user: UserProfile | null;
  authToken: string | null;
  cities: CityConfig[];
  activeCityId: string;
  activeCity: CityConfig | undefined;
  setActiveCityId: (cityId: string) => void;
  unitSystem: UnitSystem;
  setUnitSystem: (u: UnitSystem) => Promise<void>;
  issues: InfrastructureIssue[];
  loadingIssues: boolean;
  refreshIssues: (cityOverride?: string) => Promise<void>;
  selectedIssueId: string;
  setSelectedIssueId: (id: string) => void;
  weather: WeatherSnapshot | null;
  savedInterventions: SavedIntervention[];
  auditLogs: AuditLogEntry[];
  refreshGovernanceData: () => Promise<void>;
  pendingEvidenceDraft: {
    analysis: EvidenceAnalysisResult;
    imageBase64?: string;
    demoPhotoPath?: string;
    previewUrl: string;
  } | null;
  setPendingEvidenceDraft: (
    draft: {
      analysis: EvidenceAnalysisResult;
      imageBase64?: string;
      demoPhotoPath?: string;
      previewUrl: string;
    } | null
  ) => void;
  notifications: InAppNotification[];
  pushNotification: (n: Omit<InAppNotification, 'id' | 'timestamp'>) => void;
  adminStatus: { adminConfigured: boolean; envPasscodeActive: boolean } | null;
  refreshAdminStatus: () => Promise<void>;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  registerAccount: (name: string, email: string, password: string) => Promise<void>;
  claimAdminAccount: (params: {
    name: string;
    email: string;
    password: string;
    passcode?: string;
  }) => Promise<void>;
  loginDemoPersona: (persona: 'citizen' | 'analyst') => Promise<void>;
  logout: () => void;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? pathToRoute(window.location.pathname) : 'landing'
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  // Session token intentionally kept in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [cities, setCities] = useState<CityConfig[]>([]);
  const [activeCityId, setActiveCityIdState] = useState<string>('mumbai');
  const [unitSystem, setUnitSystemState] = useState<UnitSystem>('metric');
  const [issues, setIssues] = useState<InfrastructureIssue[]>([]);
  const [loadingIssues, setLoadingIssues] = useState<boolean>(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string>('iss-mum-001');
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [savedInterventions, setSavedInterventions] = useState<SavedIntervention[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [pendingEvidenceDraft, setPendingEvidenceDraft] =
    useState<AppContextValue['pendingEvidenceDraft']>(null);
  const [adminStatus, setAdminStatus] = useState<{
    adminConfigured: boolean;
    envPasscodeActive: boolean;
  } | null>(null);
  const [notifications, setNotifications] = useState<InAppNotification[]>([
    {
      id: 'notif-welcome',
      title: 'Mumbai Pilot Workspace Ready',
      detail: 'Demonstration dataset active. Open Live Demo or sign in to submit reports.',
      timestamp: new Date().toISOString(),
      tone: 'info',
    },
  ]);

  const pushNotification = useCallback(
    (n: Omit<InAppNotification, 'id' | 'timestamp'>) => {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          ...n,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const apiFetch = useCallback(
    (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: { issueId?: string }) => {
      if (options?.issueId) {
        setSelectedIssueId(options.issueId);
      }
      setRoute(nextRoute);
      const nextPath = ROUTE_PATHS[nextRoute] || '/';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(pathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshIssues = useCallback(
    async (cityOverride?: string) => {
      setLoadingIssues(true);
      try {
        const targetCity = cityOverride ?? activeCityId;
        const res = await fetch(`/api/issues?cityId=${encodeURIComponent(targetCity)}`);
        if (res.ok) {
          const data = (await res.json()) as { issues: InfrastructureIssue[] };
          setIssues(data.issues);
          if (data.issues.length > 0 && !data.issues.some((i) => i.id === selectedIssueId)) {
            setSelectedIssueId(data.issues[0].id);
          }
        }
      } finally {
        setLoadingIssues(false);
      }
    },
    [activeCityId, selectedIssueId]
  );

  const refreshGovernanceData = useCallback(async () => {
    try {
      const [intRes, audRes] = await Promise.all([
        apiFetch('/api/interventions'),
        apiFetch('/api/audit-logs'),
      ]);
      if (intRes.ok) {
        const d = (await intRes.json()) as { interventions: SavedIntervention[] };
        setSavedInterventions(d.interventions);
      }
      if (audRes.ok) {
        const d = (await audRes.json()) as { logs: AuditLogEntry[] };
        setAuditLogs(d.logs);
      }
    } catch {
      // Offline resilient: keep current state
    }
  }, [apiFetch]);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/admin-status');
      if (res.ok) {
        const d = (await res.json()) as {
          adminConfigured: boolean;
          envPasscodeActive: boolean;
        };
        setAdminStatus(d);
      }
    } catch {
      // Offline resilient
    }
  }, []);

  useEffect(() => {
    fetch('/api/cities')
      .then((r) => r.json())
      .then((d: { cities: CityConfig[] }) => {
        setCities(d.cities || []);
      })
      .catch(() => {});
    void refreshGovernanceData();
    void refreshAdminStatus();
  }, [refreshAdminStatus, refreshGovernanceData]);

  useEffect(() => {
    void refreshIssues(activeCityId);
  }, [activeCityId, refreshIssues]);

  const activeCity = cities.find((c) => c.id === activeCityId) || cities[0];

  useEffect(() => {
    if (!activeCity) return;
    fetch(
      `/api/weather?cityId=${encodeURIComponent(activeCity.id)}&lat=${activeCity.lat}&lng=${activeCity.lng}`
    )
      .then((r) => r.json())
      .then((d: { weather: WeatherSnapshot }) => {
        if (d.weather) setWeather(d.weather);
      })
      .catch(() => {});
  }, [activeCity]);

  const setActiveCityId = useCallback((cityId: string) => {
    setActiveCityIdState(cityId);
  }, []);

  const setUnitSystem = useCallback(
    async (u: UnitSystem) => {
      setUnitSystemState(u);
      if (authToken) {
        await apiFetch('/api/profile/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ cityPreference: activeCityId, unitPreference: u }),
        }).catch(() => {});
      }
    },
    [activeCityId, apiFetch, authToken]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Sign in failed.');
      }
      setUser(data.user);
      setAuthToken(data.token);
      setUnitSystemState(data.user.unitPreference);
      pushNotification({
        title: `Signed in as ${data.user.name}`,
        detail: `Active role: ${data.user.role}.`,
        tone: 'success',
      });
    },
    [pushNotification]
  );

  const registerAccount = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, cityPreference: activeCityId }),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Registration failed.');
      }
      setUser(data.user);
      setAuthToken(data.token);
      await refreshGovernanceData();
      pushNotification({
        title: 'Account Created',
        detail: 'Signed in as Citizen Reporter.',
        tone: 'success',
      });
    },
    [activeCityId, pushNotification, refreshGovernanceData]
  );

  const claimAdminAccount = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      passcode?: string;
    }) => {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Administrator setup failed.');
      }
      setUser(data.user);
      setAuthToken(data.token);
      await Promise.all([refreshGovernanceData(), refreshAdminStatus()]);
      pushNotification({
        title: 'Administrator Verified',
        detail: `Signed in as ${data.user.name} (admin). First-run setup is now locked.`,
        tone: 'success',
      });
    },
    [pushNotification, refreshAdminStatus, refreshGovernanceData]
  );

  const loginDemoPersona = useCallback(
    async (persona: 'citizen' | 'analyst') => {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona }),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Demo login failed.');
      }
      setUser(data.user);
      setAuthToken(data.token);
      pushNotification({
        title: 'Demo Session Active',
        detail: `Signed in as ${data.user.name} (${data.user.role}).`,
        tone: 'info',
      });
    },
    [pushNotification]
  );

  const logout = useCallback(() => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setUser(null);
    setAuthToken(null);
    navigate('landing');
  }, [authToken, navigate]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        authToken,
        cities,
        activeCityId,
        activeCity,
        setActiveCityId,
        unitSystem,
        setUnitSystem,
        issues,
        loadingIssues,
        refreshIssues,
        selectedIssueId,
        setSelectedIssueId,
        weather,
        savedInterventions,
        auditLogs,
        refreshGovernanceData,
        pendingEvidenceDraft,
        setPendingEvidenceDraft,
        notifications,
        pushNotification,
        adminStatus,
        refreshAdminStatus,
        loginWithCredentials,
        registerAccount,
        claimAdminAccount,
        loginDemoPersona,
        logout,
        apiFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
