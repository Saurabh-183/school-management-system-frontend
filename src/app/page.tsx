'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Box, CircularProgress, Typography } from '@mui/material';
import { School as SchoolIcon } from '@mui/icons-material';
import { useAppContext } from '@/components/providers/AppProviders';
import { MuiAuthScreen } from '@/components/auth/MuiAuthScreen';
import { ROLE_ROUTE_MAP } from '@/lib/types';

export default function HomePage() {
  const router = useRouter();
  const { currentUser, isHydrating, themeMode, toggleThemeMode, handleAuthSuccess } = useAppContext();

  useEffect(() => {
    if (!isHydrating && currentUser) {
      router.replace(ROLE_ROUTE_MAP[currentUser.role]);
    }
  }, [currentUser, isHydrating, router]);

  if (isHydrating || currentUser) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          gap: 2,
        }}
      >
        <Box
          sx={{
            width: 52,
            height: 52,
            borderRadius: 3,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SchoolIcon sx={{ fontSize: 28 }} />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {currentUser ? `Redirecting to ${currentUser.role} portal...` : 'Loading Mentora...'}
        </Typography>
        <CircularProgress size={24} />
      </Box>
    );
  }

  return (
    <MuiAuthScreen
      onAuthSuccess={(user) => {
        handleAuthSuccess(user);
        router.replace(ROLE_ROUTE_MAP[user.role]);
      }}
      themeMode={themeMode}
      onToggleTheme={toggleThemeMode}
    />
  );
}
