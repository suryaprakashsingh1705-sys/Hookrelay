import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, workspaceApi } from '../services/api';
import { useTheme, ThemeMode } from './ThemeContext';
import type { User, Workspace } from '../types';

interface AuthContextValue {
  user: User | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    username?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspaces: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(() =>
    localStorage.getItem('hookrelay_workspace_id')
  );
  const [loading, setLoading] = useState(true);
  const { setThemeMode } = useTheme();

  const syncUserTheme = useCallback(
    (loadedUser: User) => {
      const dbTheme = loadedUser.preferences?.theme;
      if (dbTheme) {
        setThemeMode(dbTheme.toLowerCase() as ThemeMode);
      }
    },
    [setThemeMode]
  );

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveWorkspaceIdState(id);
    localStorage.setItem('hookrelay_workspace_id', id);
  }, []);

  const refreshWorkspaces = useCallback(async () => {
    const res = await workspaceApi.list();
    const list: Workspace[] = res.data.data;
    setWorkspaces(list);
    if (list.length > 0) {
      const savedId = localStorage.getItem('hookrelay_workspace_id');
      const found = list.find((w) => w.id === savedId);
      if (!found) {
        setActiveWorkspaceId(list[0].id);
      }
    }
  }, [setActiveWorkspaceId]);

  const refreshUser = useCallback(async () => {
    const res = await authApi.me();
    const loaded: User = res.data.data;
    setUser(loaded);
    syncUserTheme(loaded);
  }, [syncUserTheme]);

  useEffect(() => {
    // Supports both Bearer token (localStorage) and HttpOnly cookie session (e.g. Google OAuth)
    Promise.all([refreshUser(), refreshWorkspaces()])
      .catch(() => {
        localStorage.removeItem('hookrelay_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshUser, refreshWorkspaces]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('hookrelay_token', res.data.data.token);
    const loggedInUser: User = res.data.data.user;
    setUser(loggedInUser);
    syncUserTheme(loggedInUser);
    await refreshWorkspaces();
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    username?: string
  ) => {
    const res = await authApi.register({ name, email, password, username });
    localStorage.setItem('hookrelay_token', res.data.data.token);
    const registeredUser: User = res.data.data.user;
    setUser(registeredUser);
    syncUserTheme(registeredUser);
    await refreshWorkspaces();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('hookrelay_token');
    localStorage.removeItem('hookrelay_workspace_id');
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceIdState(null);
  };

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        loading,
        login,
        register,
        logout,
        refreshWorkspaces,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(ThemeContextCompat(AuthContext));
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

function ThemeContextCompat<T>(c: React.Context<T>) {
  return c;
}
