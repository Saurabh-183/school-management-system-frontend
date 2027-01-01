'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material';
import {
  LockOutlined as LockIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import { api } from '@/lib/api';
import { AppNotification, ROLE_ROUTE_MAP, UserRole } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';
import { MuiNavbar } from '@/components/mui/MuiNavbar';
import { MuiAuthScreen } from '@/components/auth/MuiAuthScreen';
import { MuiNotificationDrawer } from '@/components/notifications/MuiNotificationDrawer';
import { AntiScreenshotProtection } from '@/components/security/AntiScreenshotProtection';

interface NavLinkItem {
  label: string;
  href: string;
  roles: UserRole[];
}

const PORTAL_NAV_LINKS: NavLinkItem[] = [
  { label: 'Super Admin', href: '/super-admin', roles: ['SUPER_ADMIN'] },
  { label: 'Principal Center', href: '/principal', roles: ['SUPER_ADMIN', 'PRINCIPAL'] },
  { label: 'Admin & Academic Setup', href: '/admin', roles: ['SUPER_ADMIN', 'PRINCIPAL', 'ADMIN'] },
  { label: 'Teacher Workspace', href: '/teacher', roles: ['SUPER_ADMIN', 'PRINCIPAL', 'ADMIN', 'TEACHER'] },
  { label: 'Student Portal', href: '/student', roles: ['SUPER_ADMIN', 'STUDENT'] },
  { label: 'Parent Portal', href: '/parent', roles: ['SUPER_ADMIN', 'PARENT'] },
];

interface RoleGuardShellProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  onOpenCreateSession?: () => void;
  onOpenCreateUser?: () => void;
}

export function RoleGuardShell({
  allowedRoles,
  children,
  onOpenCreateSession,
  onOpenCreateUser,
}: RoleGuardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const {
    currentUser,
    isHydrating,
    isImpersonating,
    themeMode,
    toggleThemeMode,
    handleAuthSuccess,
    handleLogout,
    notify,
  } = useAppContext();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', currentUser?._id],
    queryFn: () => api.getNotifications(),
    enabled: Boolean(currentUser),
    refetchInterval: 25_000,
  });

  const accessibleLinks = useMemo(() => {
    if (!currentUser) return [];
    return PORTAL_NAV_LINKS.filter((item) => item.roles.includes(currentUser.role));
  }, [currentUser]);

  if (isHydrating) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SchoolIcon />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>Mentora Platform</Typography>
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (!currentUser) {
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

  const isAuthorized = allowedRoles.includes(currentUser.role);
  const homeRoute = ROLE_ROUTE_MAP[currentUser.role];

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    await queryClient.invalidateQueries({ queryKey: ['notifications', currentUser._id] });
  };

  const handleNotificationClick = async (n: AppNotification) => {
    if (!n.isRead) {
      await api.markNotificationRead(n._id);
      await queryClient.invalidateQueries({ queryKey: ['notifications', currentUser._id] });
    }
    setDrawerOpen(false);
  };

  return (
    <AntiScreenshotProtection currentUser={currentUser}>
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
        {isImpersonating && (
          <Box sx={{ bgcolor: '#0f172a', color: '#ffffff', py: 1, px: 3, borderBottom: '2px solid #f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, position: 'sticky', top: 0, zIndex: 1200 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Viewing as <strong>{currentUser.fullName}</strong> ({currentUser.role})
            </Typography>
            <Button
              size="small"
              variant="contained"
              color="warning"
              onClick={() => {
                handleLogout();
                router.replace('/super-admin');
              }}
              sx={{ fontWeight: 700 }}
            >
              Exit Stealth Mode
            </Button>
          </Box>
        )}

        <MuiNavbar
          users={[]}
          currentUser={currentUser}
          activeUserId={currentUser._id}
          onUserChange={() => undefined}
          onOpenCreateSession={onOpenCreateSession || (() => notify('info', 'Navigate to Teacher Workspace to create sessions.'))}
          onOpenCreateUser={onOpenCreateUser || (() => router.push('/admin'))}
          onOpenAuthModal={() => router.push('/')}
          onLogout={() => {
            handleLogout();
            router.replace('/');
          }}
          isImpersonating={isImpersonating}
          onExitImpersonation={() => {
            handleLogout();
            router.replace('/super-admin');
          }}
          unreadNotificationsCount={notificationsQuery.data?.unreadCount || 0}
          onOpenNotifications={() => setDrawerOpen(true)}
          themeMode={themeMode}
          onToggleTheme={toggleThemeMode}
        />

        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper', py: 1 }}>
          <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            {accessibleLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Chip
                  key={item.href}
                  component={Link}
                  href={item.href}
                  label={item.label}
                  clickable
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  sx={{ fontWeight: 600 }}
                />
              );
            })}
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: 4, flex: 1 }}>
          {isAuthorized ? (
            children
          ) : (
            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
              <LockIcon color="error" sx={{ fontSize: 44, mb: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Access Restricted for Role: {currentUser.role}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Your account does not have permission to view <strong>{pathname}</strong>.
              </Typography>
              <Button variant="contained" onClick={() => router.replace(homeRoute)}>
                Return to Your Portal ({homeRoute})
              </Button>
            </Paper>
          )}
        </Container>

        <Box component="footer" sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Mentora • Multi-Tenant School ERP & Academic Platform
          </Typography>
        </Box>

        <MuiNotificationDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          userId={currentUser._id}
          notifications={notificationsQuery.data?.notifications || []}
          unreadCount={notificationsQuery.data?.unreadCount || 0}
          isLoading={notificationsQuery.isLoading}
          onMarkAllAsRead={handleMarkAllRead}
          onNotificationClick={handleNotificationClick}
          onIncomingNotification={(notif) => {
            notify('info', `${notif.title}`);
          }}
        />
      </Box>
    </AntiScreenshotProtection>
  );
}
