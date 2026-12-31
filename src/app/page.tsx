'use client';

import React, { useEffect, useState } from 'react';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Container,
  Tabs,
  Tab,
  Snackbar,
  Alert,
  Typography,
  Chip,
  Button,
  CircularProgress,
} from '@mui/material';
import {
  EventAvailable as EventAvailableIcon,
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  School as SchoolIcon,
  Person as TeacherIcon,
  SupervisorAccount as AdminIcon,
  Security as SecurityIcon,
  AccountBalance as PrincipalIcon,
  FamilyRestroom as ParentIcon,
  FactCheck as AttendanceIcon,
  Assessment as GradesIcon,
} from '@mui/icons-material';

import { api } from '@/lib/api';
import { User } from '@/lib/types';
import { useMentoraApp } from '@/hooks/useMentoraApp';

import { MuiNavbar } from '@/components/mui/MuiNavbar';
import { MuiAuthScreen } from '@/components/auth/MuiAuthScreen';
import { MuiAvailableSessionsTable } from '@/components/mui/MuiAvailableSessionsTable';
import { MuiStudentDashboard } from '@/components/mui/MuiStudentDashboard';
import { MuiTeacherDashboard } from '@/components/mui/MuiTeacherDashboard';
import { MuiAdminDashboard } from '@/components/mui/MuiAdminDashboard';
import { MuiSuperAdminDashboard } from '@/components/mui/MuiSuperAdminDashboard';
import { MuiTeacherTable } from '@/components/mui/MuiTeacherTable';
import { MuiStudentTable } from '@/components/mui/MuiStudentTable';
import { MuiCreateSessionDialog } from '@/components/mui/MuiCreateSessionDialog';
import { MuiCreateUserDialog } from '@/components/mui/MuiCreateUserDialog';
import { MuiAuthModal } from '@/components/mui/MuiAuthModal';
import { AntiScreenshotProtection } from '@/components/security/AntiScreenshotProtection';
import { MuiStudentStudyChatbot } from '@/components/chatbot/MuiStudentStudyChatbot';
import { MuiNotificationDrawer } from '@/components/notifications/MuiNotificationDrawer';
import { MuiPrincipalDashboard } from '@/components/erp/MuiPrincipalDashboard';
import { MuiParentDashboard } from '@/components/erp/MuiParentDashboard';
import { MuiAcademicsPanel } from '@/components/erp/MuiAcademicsPanel';
import { MuiGradesFeesPanel } from '@/components/erp/MuiGradesFeesPanel';
import { MuiSchoolTenantsSection } from '@/components/erp/MuiSchoolTenantsSection';

function TrialBanner({ currentUser }: { currentUser: User }) {
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number; isExpired: boolean }>({
    hours: 72,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });

  useEffect(() => {
    if (!currentUser.isTrial || !currentUser.trialExpiresAt) return;
    const calc = () => {
      const diff = new Date(currentUser.trialExpiresAt!).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, isExpired: true });
      } else {
        setTimeLeft({
          hours: Math.floor(diff / 3600000),
          minutes: Math.floor((diff % 3600000) / 60000),
          seconds: Math.floor((diff % 60000) / 1000),
          isExpired: false,
        });
      }
    };
    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [currentUser]);

  if (!currentUser.isTrial) return null;

  return (
    <Box
      sx={(t) => ({
        bgcolor: timeLeft.isExpired
          ? t.palette.mode === 'dark'
            ? 'rgba(220, 38, 38, 0.14)'
            : '#fef2f2'
          : t.palette.mode === 'dark'
            ? 'rgba(217, 119, 6, 0.14)'
            : '#fffbeb',
        borderBottom: '1px solid',
        borderColor: 'divider',
        py: 1,
        px: 2,
        textAlign: 'center',
      })}
    >
      <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {timeLeft.isExpired ? '72-Hour Free Trial Expired' : '72-Hour Student Evaluation Trial'}:
        </Typography>
        <Chip
          label={timeLeft.isExpired ? 'Access Expired' : `${timeLeft.hours}h ${timeLeft.minutes}m ${timeLeft.seconds}s remaining`}
          color={timeLeft.isExpired ? 'error' : 'warning'}
          size="small"
          sx={{ fontWeight: 700, fontFamily: 'monospace' }}
        />
      </Container>
    </Box>
  );
}

export default function Home() {
  const app = useMentoraApp();

  const getDashboardTabInfo = () => {
    switch (app.currentUser?.role) {
      case 'SUPER_ADMIN':
        return { label: 'Super Admin Center', icon: <SecurityIcon fontSize="small" /> };
      case 'PRINCIPAL':
        return { label: 'Principal Portal', icon: <PrincipalIcon fontSize="small" /> };
      case 'ADMIN':
        return { label: 'Admin Portal', icon: <AdminIcon fontSize="small" /> };
      case 'TEACHER':
        return { label: 'Teacher Schedule', icon: <TeacherIcon fontSize="small" /> };
      case 'PARENT':
        return { label: 'Parent Portal', icon: <ParentIcon fontSize="small" /> };
      default:
        return { label: 'My Learning Schedule', icon: <DashboardIcon fontSize="small" /> };
    }
  };

  if (app.isHydrating) {
    return (
      <ThemeProvider theme={app.activeTheme}>
        <CssBaseline />
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', gap: 2 }}>
          <Box sx={{ width: 52, height: 52, borderRadius: 3, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SchoolIcon sx={{ fontSize: 28 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Mentora Platform</Typography>
          <CircularProgress size={24} />
        </Box>
      </ThemeProvider>
    );
  }

  if (!app.currentUser) {
    return (
      <ThemeProvider theme={app.activeTheme}>
        <CssBaseline />
        <MuiAuthScreen onAuthSuccess={app.handleAuthSuccess} themeMode={app.themeMode} onToggleTheme={app.toggleThemeMode} />
        <Snackbar open={app.snackbar.open} autoHideDuration={4000} onClose={() => app.setSnackbar((p) => ({ ...p, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert severity={app.snackbar.type} onClose={() => app.setSnackbar((p) => ({ ...p, open: false }))} sx={{ width: '100%' }}>
            {app.snackbar.message}
          </Alert>
        </Snackbar>
      </ThemeProvider>
    );
  }

  const dashboardTabInfo = getDashboardTabInfo();

  return (
    <ThemeProvider theme={app.activeTheme}>
      <CssBaseline />
      <AntiScreenshotProtection currentUser={app.currentUser}>
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          {app.isImpersonating && (
            <Box sx={{ bgcolor: '#0f172a', color: '#ffffff', py: 1, px: { xs: 2, sm: 3 }, borderBottom: '2px solid #f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, position: 'sticky', top: 0, zIndex: 1200 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Viewing as <strong>{app.currentUser.fullName}</strong> ({app.currentUser.role})
              </Typography>
              <Button size="small" variant="contained" color="warning" onClick={app.handleLogout} sx={{ fontWeight: 700 }}>
                Exit Stealth Mode
              </Button>
            </Box>
          )}

          <MuiNavbar
            users={app.users}
            currentUser={app.currentUser}
            activeUserId={app.activeUserId}
            onUserChange={(id) => app.setActiveUserId(id)}
            onOpenCreateSession={() => {
              app.setPreselectedTeacherId(app.currentUser?.role === 'TEACHER' && app.currentUser.teacherId ? app.currentUser.teacherId : '');
              app.setIsCreateSessionOpen(true);
            }}
            onOpenCreateUser={() => app.setIsCreateUserOpen(true)}
            onOpenAuthModal={() => app.setIsAuthModalOpen(true)}
            onLogout={app.handleLogout}
            isImpersonating={app.isImpersonating}
            onExitImpersonation={app.handleLogout}
            unreadNotificationsCount={app.unreadNotificationsCount}
            onOpenNotifications={() => app.setIsNotificationDrawerOpen(true)}
            themeMode={app.themeMode}
            onToggleTheme={app.toggleThemeMode}
          />

          {app.currentUser.isTrial && <TrialBanner currentUser={app.currentUser} />}

          <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Container maxWidth="lg">
              <Tabs value={app.tabIndex} onChange={(_, val) => app.setTabIndex(val)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ minHeight: 48 }}>
                <Tab icon={<EventAvailableIcon fontSize="small" />} iconPosition="start" label={`Available Sessions (${app.totalSessions})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
                <Tab icon={dashboardTabInfo.icon} iconPosition="start" label={dashboardTabInfo.label} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
                <Tab icon={<SchoolIcon fontSize="small" />} iconPosition="start" label={`Students (${app.studentUsers.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
                <Tab icon={<PeopleIcon fontSize="small" />} iconPosition="start" label={`Teachers (${app.teachers.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
                <Tab icon={<AttendanceIcon fontSize="small" />} iconPosition="start" label="Academics & Attendance" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
                <Tab icon={<GradesIcon fontSize="small" />} iconPosition="start" label="Grades, Fees & Notices" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }} />
              </Tabs>
            </Container>
          </Box>

          <Container maxWidth="lg" sx={{ py: 4, flex: 1 }}>
            {app.tabIndex === 0 && (
              <MuiAvailableSessionsTable
                sessions={app.availableSessions}
                totalSessions={app.totalSessions}
                selectedDate={app.selectedDate}
                onDateChange={(d) => { app.setSelectedDate(d); app.setPage(0); }}
                page={app.page}
                rowsPerPage={app.rowsPerPage}
                onPageChange={(p) => app.setPage(p)}
                onRowsPerPageChange={(r) => { app.setRowsPerPage(r); app.setPage(0); }}
                searchQuery={app.searchQuery}
                onSearchChange={(q) => { app.setSearchQuery(q); app.setPage(0); }}
                activeUser={app.users.find((u) => u._id === app.activeUserId) || app.currentUser}
                currentUser={app.currentUser}
                onOpenAuthModal={() => app.setIsAuthModalOpen(true)}
                onBookSession={app.handleBookSession}
                onRefresh={() => app.fetchAvailableSessions(app.selectedDate, app.page, app.rowsPerPage, app.searchQuery)}
                isLoading={app.isSessionsLoading}
              />
            )}

            {app.tabIndex === 1 && (
              <>
                {app.currentUser.role === 'SUPER_ADMIN' && (
                  <Box className="flex flex-col gap-6">
                    <MuiSchoolTenantsSection onUpdated={app.refreshCoreDirectories} />
                    <MuiSuperAdminDashboard
                      currentUser={app.currentUser}
                      onRefreshAll={() => app.fetchAvailableSessions(app.selectedDate, app.page, app.rowsPerPage, app.searchQuery)}
                      onAuthSuccess={app.handleAuthSuccess}
                    />
                  </Box>
                )}
                {app.currentUser.role === 'PRINCIPAL' && (
                  <MuiPrincipalDashboard currentUser={app.currentUser} onRefreshAll={app.refreshCoreDirectories} />
                )}
                {app.currentUser.role === 'PARENT' && <MuiParentDashboard currentUser={app.currentUser} />}
                {app.currentUser.role === 'TEACHER' && (
                  <MuiTeacherDashboard
                    teacherData={app.teacherSessions}
                    currentUser={app.currentUser}
                    onOpenScheduleSlot={() => {
                      if (app.currentUser?.teacherId) app.setPreselectedTeacherId(app.currentUser.teacherId);
                      app.setIsCreateSessionOpen(true);
                    }}
                    onCompleteSession={app.handleCompleteSession}
                    onRefresh={() => {
                      if (app.currentUser?.teacherId) app.fetchTeacherSessions(app.currentUser.teacherId);
                    }}
                    isLoading={app.isTeacherSessionsLoading}
                  />
                )}
                {app.currentUser.role === 'ADMIN' && (
                  <MuiAdminDashboard
                    adminData={app.adminData}
                    currentUser={app.currentUser}
                    onOpenCreateSession={() => { app.setPreselectedTeacherId(''); app.setIsCreateSessionOpen(true); }}
                    onOpenCreateUser={() => app.setIsCreateUserOpen(true)}
                    onRefresh={app.fetchAdminData}
                    isLoading={app.isAdminDataLoading}
                  />
                )}
                {app.currentUser.role === 'STUDENT' && (
                  <MuiStudentDashboard
                    userSessions={app.userSessions}
                    currentUser={app.currentUser}
                    onExploreAvailableSlots={() => app.setTabIndex(0)}
                    isLoading={app.isUserSessionsLoading}
                  />
                )}
              </>
            )}

            {app.tabIndex === 2 && (
              <MuiStudentTable
                students={app.studentUsers}
                currentUser={app.currentUser}
                onStudentEnrolled={async () => {
                  const refreshedUsers = await api.getUsers();
                  app.setUsers(refreshedUsers);
                  app.showNotification('success', 'Student directory updated!');
                }}
              />
            )}

            {app.tabIndex === 3 && (
              <MuiTeacherTable
                teachers={app.teachers}
                currentUser={app.currentUser}
                onScheduleForTeacher={(teacherId) => {
                  app.setPreselectedTeacherId(teacherId);
                  app.setIsCreateSessionOpen(true);
                }}
                onTeacherCreated={async () => {
                  const refreshed = await api.getTeachers();
                  app.setTeachers(refreshed);
                  app.showNotification('success', 'New teacher profile registered!');
                }}
              />
            )}

            {app.tabIndex === 4 && (
              <MuiAcademicsPanel currentUser={app.currentUser} teachers={app.teachers} students={app.studentUsers} />
            )}

            {app.tabIndex === 5 && (
              <MuiGradesFeesPanel currentUser={app.currentUser} students={app.studentUsers} />
            )}
          </Container>

          <Box component="footer" sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Mentora • Multi-Tenant School ERP & Session Platform
            </Typography>
          </Box>

          <MuiAuthModal open={app.isAuthModalOpen} onClose={() => app.setIsAuthModalOpen(false)} onAuthSuccess={app.handleAuthSuccess} />
          <MuiCreateSessionDialog open={app.isCreateSessionOpen} onClose={() => app.setIsCreateSessionOpen(false)} teachers={app.teachers} defaultTeacherId={app.preselectedTeacherId} onSubmit={app.handleCreateSession} />
          <MuiCreateUserDialog open={app.isCreateUserOpen} onClose={() => app.setIsCreateUserOpen(false)} onSubmit={app.handleCreateUser} />
          <Snackbar open={app.snackbar.open} autoHideDuration={4000} onClose={() => app.setSnackbar((p) => ({ ...p, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
            <Alert severity={app.snackbar.type} onClose={() => app.setSnackbar((p) => ({ ...p, open: false }))} sx={{ width: '100%' }}>
              {app.snackbar.message}
            </Alert>
          </Snackbar>
          <MuiNotificationDrawer open={app.isNotificationDrawerOpen} onClose={() => app.setIsNotificationDrawerOpen(false)} notifications={app.notifications} unreadCount={app.unreadNotificationsCount} isLoading={app.isNotificationsLoading} onMarkAllAsRead={app.handleMarkAllNotificationsRead} onNotificationClick={app.handleNotificationClick} />
          <MuiStudentStudyChatbot currentUser={app.currentUser} />
        </Box>
      </AntiScreenshotProtection>
    </ThemeProvider>
  );
}
