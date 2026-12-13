'use client';

import { createTheme, PaletteMode } from '@mui/material/styles';

export type ThemeMode = PaletteMode;

export function getAppTheme(mode: ThemeMode) {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? '#6366f1' : '#18181b',
        light: isDark ? '#818cf8' : '#27272a',
        dark: isDark ? '#4f46e5' : '#09090b',
        contrastText: '#ffffff',
      },
      secondary: {
        main: isDark ? '#8b5cf6' : '#4f46e5',
      },
      background: {
        default: isDark ? '#09090b' : '#fafafa',
        paper: isDark ? '#111827' : '#ffffff',
      },
      success: {
        main: isDark ? '#10b981' : '#059669',
        light: isDark ? '#064e3b' : '#d1fae5',
      },
      info: {
        main: isDark ? '#38bdf8' : '#0284c7',
        light: isDark ? '#0c4a6e' : '#e0f2fe',
      },
      warning: {
        main: isDark ? '#f59e0b' : '#d97706',
        light: isDark ? '#451a03' : '#fef3c7',
      },
      error: {
        main: isDark ? '#f87171' : '#dc2626',
        light: isDark ? '#450a0a' : '#fee2e2',
      },
      text: {
        primary: isDark ? '#f8fafc' : '#09090b',
        secondary: isDark ? '#94a3b8' : '#71717a',
      },
      divider: isDark ? 'rgba(148, 163, 184, 0.16)' : '#e4e4e7',
    },
    typography: {
      fontFamily: 'inherit',
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 8,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 12,
            border: isDark ? '1px solid rgba(148, 163, 184, 0.16)' : '1px solid #e4e4e7',
            boxShadow: isDark
              ? '0 4px 16px rgba(0, 0, 0, 0.35)'
              : '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            borderRadius: 0,
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            backgroundColor: isDark ? '#0f172a' : '#f4f4f5',
            color: isDark ? '#cbd5e1' : '#52525b',
            fontWeight: 600,
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          },
          body: {
            fontSize: '0.8125rem',
            color: isDark ? '#e2e8f0' : '#18181b',
          },
        },
      },
    },
  });
}

export const theme = getAppTheme('light');
