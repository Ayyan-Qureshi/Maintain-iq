import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { Asset, MaintenanceIssue, Role } from './types';
import { getAssets, getIssues, seedDemoData, resetDemoData as resetData } from './data';

const AUTH_KEY = 'maintainiq_auth';
const THEME_KEY = 'maintainiq_theme';

interface AuthState {
  loggedIn: boolean;
  username: string;
  displayName: string;
  role: Role;
}

interface AppContextType {
  assets: Asset[];
  issues: MaintenanceIssue[];
  role: Role;
  setRole: (role: Role) => void;
  refreshData: () => void;
  resetDemoData: () => void;
  selectedAssetId: string | null;
  setSelectedAssetId: (id: string | null) => void;
  selectedIssueId: string | null;
  setSelectedIssueId: (id: string | null) => void;
  auth: AuthState;
  login: (username: string, password: string, role: Role) => string | null;
  logout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const USERS: Record<string, { password: string; displayName: string }> = {
  admin: { password: 'admin123', displayName: 'Administrator' },
  tech: { password: 'tech123', displayName: 'Ahmed Khan' },
};

function loadAuth(): AuthState {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* empty */ }
  return { loggedIn: false, username: '', displayName: '', role: 'admin' };
}

function saveAuth(auth: AuthState) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch { /* empty */ }
  return 'light';
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [issues, setIssues] = useState<MaintenanceIssue[]>([]);
  const [role, setRole] = useState<Role>('admin');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthState>(loadAuth);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  }, []);

  const login = useCallback((username: string, password: string, role: Role): string | null => {
    const user = USERS[username];
    if (!user || user.password !== password) {
      return 'Invalid username or password';
    }
    const newAuth: AuthState = {
      loggedIn: true,
      username,
      displayName: user.displayName,
      role,
    };
    setAuth(newAuth);
    saveAuth(newAuth);
    setRole(role);
    return null;
  }, []);

  const logout = useCallback(() => {
    const newAuth: AuthState = { loggedIn: false, username: '', displayName: '', role: 'admin' };
    setAuth(newAuth);
    saveAuth(newAuth);
    setRole('admin');
    setSelectedAssetId(null);
    setSelectedIssueId(null);
  }, []);

  const refreshData = useCallback(() => {
    setAssets(getAssets());
    setIssues(getIssues());
  }, []);

  useEffect(() => {
    const a = getAssets();
    if (a.length === 0) {
      seedDemoData();
    }
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (auth.loggedIn) {
      setRole(auth.role);
    }
  }, [auth.loggedIn, auth.role]);

  const handleResetDemoData = useCallback(() => {
    resetData();
    refreshData();
    setSelectedAssetId(null);
    setSelectedIssueId(null);
  }, [refreshData]);

  return (
    <AppContext.Provider value={{
      assets, issues, role, setRole, refreshData,
      resetDemoData: handleResetDemoData,
      selectedAssetId, setSelectedAssetId,
      selectedIssueId, setSelectedIssueId,
      auth, login, logout,
      theme, toggleTheme,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
