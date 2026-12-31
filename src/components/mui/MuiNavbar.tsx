'use client';

import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Button,
  Chip,
  IconButton,
  Tooltip,
  Avatar,
  Badge,
} from '@mui/material';
import {
  School as SchoolIcon,
  Add as AddIcon,
  PersonAdd as PersonAddIcon,
  Login as LoginIcon,
  Logout as LogoutIcon,
  SupervisorAccount as AdminIcon,
  Security as SecurityIcon,
  Person as TeacherIcon,
  Notifications as NotificationsIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  AccountBalance as PrincipalIcon,
  FamilyRestroom as ParentIcon,
} from '@mui/icons-material';
import { User, UserRole } from '@/lib/types';
import { ThemeMode } from '@/theme/theme';

interface MuiNavbarProps {
  users: User[];
  currentUser: User | null;
  activeUserId: string;
  onUserChange: (userId: string) => void;
  onOpenCreateSession: () => void;
  onOpenCreateUser: () => void;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  isImpersonating?: boolean;
  onExitImpersonation?: () => void;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}

export function MuiNavbar({
  users,
  currentUser,
  activeUserId,
  onUserChange,
  onOpenCreateSession,
  onOpenCreateUser,
  onOpenAuthModal,
  onLogout,
  isImpersonating,
  onExitImpersonation,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  themeMode,
  onToggleTheme,
}: MuiNavbarProps) {
  const getRoleLabel = (role?: UserRole): string => {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'Super Admin';
      case 'PRINCIPAL':
        return 'Principal';
      case 'ADMIN':
        return 'Admin';
      case 'TEACHER':
        return 'Teacher';
      case 'PARENT':
        return 'Parent';
      default:
        return 'Student';
    }
  };

  const getRoleIcon = (role?: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <SecurityIcon sx={{ fontSize: '0.9rem' }} />;
      case 'PRINCIPAL':
        return <PrincipalIcon sx={{ fontSize: '0.9rem' }} />;
      case 'ADMIN':
        return <AdminIcon sx={{ fontSize: '0.9rem' }} />;
      case 'TEACHER':
        return <TeacherIcon sx={{ fontSize: '0.9rem' }} />;
      case 'PARENT':
        return <ParentIcon sx={{ fontSize: '0.9rem' }} />;
      default:
        return <SchoolIcon sx={{ fontSize: '0.9rem' }} />;
    }
  };

  const canSchedule =
    currentUser?.role === 'TEACHER' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'PRINCIPAL';
  const canRegisterStudent = currentUser?.role === 'TEACHER';

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: { xs: 56, sm: 64 }, px: { xs: 1.5, sm: 2.5, md: 3 } }}>
        {/* Brand */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
          <Box
            sx={{
              width: { xs: 32, sm: 36 },
              height: { xs: 32, sm: 36 },
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SchoolIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
          </Box>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2, fontSize: { xs: '0.95rem', sm: '1rem' } }}>
                Mentora
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
              Academic Portal
            </Typography>
          </Box>
        </Box>

        {/* Center / Right: Authentication & Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.5 } }}>
          {/* User Status / Active Profile */}
          {currentUser ? (
            <Box
              sx={(t) => ({
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 0.5, sm: 1 },
                p: { xs: 0.4, sm: 0.6 },
                pr: { xs: 0.8, sm: 1.2 },
                pl: { xs: 0.6, sm: 1 },
                borderRadius: 2,
                bgcolor: t.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
                border: '1px solid',
                borderColor: 'divider',
              })}
            >
              <Avatar
                src={currentUser.avatar || undefined}
                alt={currentUser.fullName}
                sx={(t) => ({
                  width: { xs: 26, sm: 30 },
                  height: { xs: 26, sm: 30 },
                  fontSize: { xs: '0.75rem', sm: '0.8rem' },
                  fontWeight: 600,
                  bgcolor: t.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
                  color: 'text.primary',
                })}
              >
                {currentUser.fullName.charAt(0)}
              </Avatar>
              <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', lineHeight: 1.15, color: 'text.primary' }}>
                  {currentUser.fullName}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                  {currentUser.email}
                </Typography>
              </Box>

              {/* Role Badge */}
              <Chip
                icon={getRoleIcon(currentUser.role)}
                label={getRoleLabel(currentUser.role)}
                size="small"
                variant="outlined"
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: 'text.secondary',
                  borderColor: 'divider',
                  display: { xs: 'none', sm: 'inline-flex' },
                }}
              />

              {/* If in Stealth Impersonation mode, allow immediate return to Super Admin */}
              {isImpersonating && (
                <Button
                  size="small"
                  variant="contained"
                  color="warning"
                  startIcon={<SecurityIcon sx={{ fontSize: '0.85rem' }} />}
                  onClick={onExitImpersonation}
                  sx={{
                    fontSize: '0.72rem',
                    textTransform: 'none',
                    fontWeight: 800,
                    py: 0.2,
                    px: { xs: 0.8, sm: 1.2 },
                    height: 26,
                    borderRadius: 1.5,
                    bgcolor: '#d97706',
                    color: '#ffffff',
                    '&:hover': { bgcolor: '#b45309' },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Exit Stealth (Return to SA)</Box>
                  <Box component="span" sx={{ display: { xs: 'inline', md: 'none' } }}>Exit SA</Box>
                </Button>
              )}

              {/* Logout Button */}
              <Tooltip title="Log out">
                <Button
                  size="small"
                  variant="text"
                  color="inherit"
                  startIcon={<LogoutIcon sx={{ fontSize: '0.85rem' }} />}
                  onClick={onLogout}
                  sx={{
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    fontWeight: 500,
                    color: 'text.secondary',
                    py: 0.25,
                    px: { xs: 0.6, sm: 1 },
                    minWidth: { xs: 30, sm: 'auto' },
                    height: 26,
                    borderRadius: 1.5,
                    '&:hover': {
                      color: 'error.main',
                      bgcolor: 'action.hover',
                    },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Log out</Box>
                </Button>
              </Tooltip>
            </Box>
          ) : (
            <Button
              variant="contained"
              size="small"
              startIcon={<LoginIcon />}
              onClick={onOpenAuthModal}
              sx={{ fontWeight: 700, fontSize: { xs: '0.75rem', sm: '0.8125rem' } }}
            >
              Sign In
            </Button>
          )}

          {/* Schedule Slot (Teacher / Admin Only) */}
          {canSchedule && (
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={onOpenCreateSession}
              sx={{ fontWeight: 600, px: { xs: 1, sm: 1.5 }, minWidth: { xs: 'auto', sm: 64 }, fontSize: { xs: '0.72rem', sm: '0.8125rem' } }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Schedule Slot</Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Slot</Box>
            </Button>
          )}

          {/* Quick Register Student Modal (Teacher / Admin Only) */}
          {canRegisterStudent && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PersonAddIcon />}
              onClick={onOpenCreateUser}
              sx={{ display: { xs: 'none', lg: 'inline-flex' }, fontWeight: 500 }}
            >
              Register Student
            </Button>
          )}

          {/* Notifications Bell (Top Right Corner with Live Badge) */}
          {currentUser && (
            <Tooltip title={unreadNotificationsCount > 0 ? `${unreadNotificationsCount} unread notification(s)` : 'Notifications'}>
              <IconButton
                size="small"
                onClick={onOpenNotifications}
                sx={(t) => ({
                  width: { xs: 32, sm: 36 },
                  height: { xs: 32, sm: 36 },
                  border: '1px solid',
                  borderColor:
                    unreadNotificationsCount > 0
                      ? t.palette.mode === 'dark'
                        ? 'rgba(248, 113, 113, 0.5)'
                        : '#fca5a5'
                      : 'divider',
                  bgcolor:
                    unreadNotificationsCount > 0
                      ? t.palette.mode === 'dark'
                        ? 'rgba(220, 38, 38, 0.16)'
                        : '#fef2f2'
                      : 'background.paper',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor:
                      unreadNotificationsCount > 0
                        ? t.palette.mode === 'dark'
                          ? 'rgba(220, 38, 38, 0.25)'
                          : '#fee2e2'
                        : 'action.hover',
                    transform: 'scale(1.05)',
                  },
                })}
              >
                <Badge
                  badgeContent={unreadNotificationsCount}
                  color="error"
                  max={99}
                  sx={{
                    '& .MuiBadge-badge': {
                      fontSize: '0.65rem',
                      height: 18,
                      minWidth: 18,
                      fontWeight: 800,
                    },
                  }}
                >
                  <NotificationsIcon
                    sx={{
                      fontSize: { xs: 18, sm: 20 },
                      color: unreadNotificationsCount > 0 ? 'error.main' : 'text.secondary',
                    }}
                  />
                </Badge>
              </IconButton>
            </Tooltip>
          )}

          {/* Dark / Light Mode Toggle (Top-Right Corner) */}
          <Tooltip title={themeMode === 'dark' ? 'Switch to Light Mode' : 'Enable Dark Mode'}>
            <IconButton
              size="small"
              aria-label="Toggle dark mode"
              onClick={onToggleTheme}
              sx={{
                width: { xs: 32, sm: 36 },
                height: { xs: 32, sm: 36 },
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                color: themeMode === 'dark' ? '#fbbf24' : 'text.primary',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: 'action.hover',
                  transform: 'scale(1.05)',
                },
              }}
            >
              {themeMode === 'dark' ? (
                <LightModeIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
              ) : (
                <DarkModeIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
