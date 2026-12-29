'use client';

import { createTheme, PaletteMode } from '@mui/material/styles';

export type ThemeMode = PaletteMode;

export function getAppTheme(mode: ThemeMode) {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? '#60a5fa' : '#2563eb',
        light: isDark ? '#93c5fd' : '#3b82f6',
        dark: isDark ? '#3b82f6' : '#1d4ed8',
        contrastText: isDark ? '#0f172a' : '#ffffff',
      },
      secondary: {
        main: isDark ? '#94a3b8' : '#475569',
      },
      background: {
        default: isDark ? '#14161a' : '#f8fafc',
        paper: isDark ? '#1b1e24' : '#ffffff',
      },
      success: {
        main: isDark ? '#34d399' : '#059669',
        light: isDark ? '#064e3b' : '#ecfdf5',
      },
      info: {
        main: isDark ? '#60a5fa' : '#0284c7',
        light: isDark ? '#1e3a5f' : '#e0f2fe',
      },
      warning: {
        main: isDark ? '#fbbf24' : '#d97706',
        light: isDark ? '#451a03' : '#fffbeb',
      },
      error: {
        main: isDark ? '#f87171' : '#dc2626',
        light: isDark ? '#450a0a' : '#fef2f2',
      },
      text: {
        primary: isDark ? '#e5e7eb' : '#111827',
        secondary: isDark ? '#9ca3af' : '#6b7280',
      },
      divider: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb',
    },
    typography: {
      fontFamily: 'inherit',
      button: {
        textTransform: 'none',
        fontWeight: 500,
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
            fontWeight: 500,
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 500,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 10,
            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e5e7eb',
            boxShadow: isDark ? 'none' : '0 1px 2px rgba(15, 23, 42, 0.04)',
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
            boxShadow: 'none',
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            backgroundColor: isDark ? '#16191f' : '#f9fafb',
            color: isDark ? '#9ca3af' : '#6b7280',
            fontWeight: 600,
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          },
          body: {
            fontSize: '0.84rem',
            color: isDark ? '#e5e7eb' : '#1f2937',
          },
        },
      },
    },
  });
}

export const theme = getAppTheme('light');
