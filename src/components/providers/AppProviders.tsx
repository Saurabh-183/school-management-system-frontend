'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, CssBaseline, Snackbar, Alert } from '@mui/material';
import { getAppTheme, ThemeMode } from '@/theme/theme';
import { api, getStoredToken, getStoredUser, isCurrentlyImpersonating } from '@/lib/api';
import { User } from '@/lib/types';

interface AppContextValue {
  currentUser: User | null;
  isHydrating: boolean;
  isImpersonating: boolean;
  themeMode: ThemeMode;
  toggleThemeMode: () => void;
  handleAuthSuccess: (user: User, isImpersonation?: boolean) => void;
  handleLogout: () => void;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProviders');
  }
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isImpersonating, setIsImpersonating] = useState<boolean>(false);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    type: 'success' | 'error' | 'info';
    message: string;
  }>({ open: false, type: 'info', message: '' });

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('mentora_theme_mode') : null;
    const initialMode: ThemeMode =
      saved === 'dark' || saved === 'light'
        ? saved
        : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-theme', initialMode);
    Promise.resolve().then(() => setThemeMode(initialMode));
  }, []);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      Promise.resolve().then(() => {
        if (active) setIsHydrating(false);
      });
      return () => {
        active = false;
      };
    }

    api
      .getMe()
      .then((freshUser) => {
        if (!active) return;
        setCurrentUser(freshUser);
        setIsImpersonating(isCurrentlyImpersonating());
      })
      .catch(() => {
        if (!active) return;
        api.logout();
        setCurrentUser(null);
        setIsImpersonating(false);
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('mentora_theme_mode', next);
      document.documentElement.setAttribute('data-theme', next);
      return next;
    });
  }, []);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setSnackbar({ open: true, type, message });
  }, []);

  const handleAuthSuccess = useCallback(
    (user: User, impersonatingFlag?: boolean) => {
      queryClient.clear();
      setCurrentUser(user);
      setIsImpersonating(Boolean(impersonatingFlag ?? isCurrentlyImpersonating()));
      notify('success', `Signed in as ${user.fullName} (${user.role})`);
    },
    [notify, queryClient]
  );

  const handleLogout = useCallback(() => {
    if (isCurrentlyImpersonating()) {
      const restored = api.exitImpersonation();
      if (restored) {
        queryClient.clear();
        setCurrentUser(restored.user);
        setIsImpersonating(false);
        notify('success', `Returned to ${restored.user.fullName} (Super Admin).`);
        return;
      }
    }
    api.logout();
    queryClient.clear();
    setCurrentUser(null);
    setIsImpersonating(false);
    notify('info', 'Logged out successfully.');
  }, [notify, queryClient]);

  const activeTheme = useMemo(() => getAppTheme(themeMode), [themeMode]);

  const value = useMemo<AppContextValue>(
    () => ({
      currentUser,
      isHydrating,
      isImpersonating,
      themeMode,
      toggleThemeMode,
      handleAuthSuccess,
      handleLogout,
      notify,
    }),
    [currentUser, isHydrating, isImpersonating, themeMode, toggleThemeMode, handleAuthSuccess, handleLogout, notify]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={value}>
        <ThemeProvider theme={activeTheme}>
          <CssBaseline />
          {children}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={4000}
            onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <Alert
              severity={snackbar.type}
              onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
              sx={{ width: '100%' }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </ThemeProvider>
      </AppContext.Provider>
    </QueryClientProvider>
  );
}
