'use client';

import React, { useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import { api } from '@/lib/api';
import { User } from '@/lib/types';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleErrorResponse {
  type?: string;
  message?: string;
}

interface GoogleOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    prompt?: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: GoogleErrorResponse) => void;
  }) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2Namespace;
      };
    };
  }
}

let gsiLoadPromise: Promise<void> | null = null;

function loadGoogleGsiScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve());
      existingScript.addEventListener('error', () => {
        gsiLoadPromise = null;
        reject(new Error('Failed to load Google Sign-In script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Sign-In script. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

function GoogleLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  disabled?: boolean;
  label?: string;
  onAuthSuccess: (user: User) => void;
  onError: (message: string) => void;
}

export function GoogleSignInButton({
  disabled = false,
  label = 'Continue with Google',
  onAuthSuccess,
  onError,
}: GoogleSignInButtonProps) {
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleClick = async () => {
    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
    if (!googleClientId) {
      onError(
        'Google Sign-In is not configured yet. Please add NEXT_PUBLIC_GOOGLE_CLIENT_ID in frontend/.env.local and GOOGLE_CLIENT_ID in backend/.env.'
      );
      return;
    }

    setGoogleLoading(true);
    try {
      await loadGoogleGsiScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error('Google OAuth2 client could not be initialized.');
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse.error || !tokenResponse.access_token) {
            setGoogleLoading(false);
            if (tokenResponse.error !== 'access_denied' && tokenResponse.error !== 'popup_closed_by_user') {
              onError(tokenResponse.error_description || 'Google sign-in was not completed.');
            }
            return;
          }

          try {
            const res = await api.googleLogin({ accessToken: tokenResponse.access_token });
            onAuthSuccess(res.user);
          } catch (err: unknown) {
            onError(err instanceof Error ? err.message : 'Google authentication failed.');
          } finally {
            setGoogleLoading(false);
          }
        },
        error_callback: (err) => {
          setGoogleLoading(false);
          if (err?.type === 'popup_failed_to_open') {
            onError('Google sign-in popup was blocked by your browser. Please allow popups for this site.');
          } else if (err?.type && err.type !== 'popup_closed') {
            onError(err.message || 'Google sign-in could not be started.');
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err: unknown) {
      setGoogleLoading(false);
      onError(err instanceof Error ? err.message : 'Unable to start Google Sign-In.');
    }
  };

  return (
    <Button
      type="button"
      variant="outlined"
      size="large"
      fullWidth
      disabled={disabled || googleLoading}
      onClick={handleGoogleClick}
      startIcon={googleLoading ? <CircularProgress size={18} color="inherit" /> : <GoogleLogoIcon />}
      sx={{
        py: 1.3,
        fontWeight: 700,
        textTransform: 'none',
        fontSize: '0.92rem',
        borderRadius: 2,
        borderColor: 'divider',
        color: 'text.primary',
        bgcolor: 'background.paper',
        '&:hover': {
          borderColor: 'text.secondary',
          bgcolor: 'action.hover',
        },
      }}
    >
      {googleLoading ? 'Connecting with Google...' : label}
    </Button>
  );
}
