'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
} from '@mui/icons-material';

import { getAppTheme, ThemeMode } from '@/theme/theme';
import { api, getStoredUser, getStoredToken, isCurrentlyImpersonating } from '@/lib/api';
import {
  User,
  Teacher,
  Session,
  UserSessionsResponse,
  TeacherSessionsResponse,
  AdminOverviewResponse,
  AppNotification,
} from '@/lib/types';

// MUI Custom Components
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
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds, isExpired: false });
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
        borderColor: timeLeft.isExpired
          ? t.palette.mode === 'dark'
            ? 'rgba(248, 113, 113, 0.35)'
            : '#fecaca'
          : t.palette.mode === 'dark'
            ? 'rgba(251, 191, 36, 0.35)'
            : '#fde68a',
        py: 1,
        px: 2,
        textAlign: 'center',
      })}
    >
      <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography
          variant="body2"
          sx={(t) => ({
            fontWeight: 700,
            color: timeLeft.isExpired
              ? t.palette.mode === 'dark'
                ? '#fca5a5'
                : '#991b1b'
              : t.palette.mode === 'dark'
                ? '#fcd34d'
                : '#92400e',
          })}
        >
          {timeLeft.isExpired ? '⚠️ 72-Hour Free Trial Expired' : '⏳ 72-Hour Student Evaluation Trial Active'}:
        </Typography>
        <Chip
          label={
            timeLeft.isExpired
              ? 'Access Expired'
              : `${timeLeft.hours}h ${timeLeft.minutes}m ${timeLeft.seconds}s remaining`
          }
          color={timeLeft.isExpired ? 'error' : 'warning'}
          size="small"
          sx={{ fontWeight: 800, fontFamily: 'monospace' }}
        />
        <Typography
          variant="caption"
          sx={(t) => ({
            color: timeLeft.isExpired
              ? t.palette.mode === 'dark'
                ? '#fecaca'
                : '#b91c1c'
              : t.palette.mode === 'dark'
                ? '#fde68a'
                : '#78350f',
            fontWeight: 500,
          })}
        >
          {timeLeft.isExpired
            ? 'Evaluation period ended. Account scheduled for archival. Contact your school administrator to unlock permanent enrollment.'
            : 'You are on a temporary 72-hour student evaluation access. Contact administration to extend full access before expiry.'}
        </Typography>
      </Container>
    </Box>
  );
}

export default function Home() {
  // Theme Mode (Light / Dark) with localStorage persistence
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('mentora_theme_mode') : null;
    const initialMode: ThemeMode =
      saved === 'dark' || saved === 'light'
        ? saved
        : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    setThemeMode(initialMode);
    document.documentElement.setAttribute('data-theme', initialMode);
  }, []);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('mentora_theme_mode', next);
      document.documentElement.setAttribute('data-theme', next);
      return next;
    });
  }, []);

  const activeTheme = useMemo(() => getAppTheme(themeMode), [themeMode]);

  // Client hydration check
  const [isHydrating, setIsHydrating] = useState<boolean>(true);

  // Authentication & RBAC State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isImpersonating, setIsImpersonating] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Navigation: 0: Available Sessions, 1: Role Dashboard, 2: Teachers
  const [tabIndex, setTabIndex] = useState<number>(0);

  // Core Data
  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [activeUserId, setActiveUserId] = useState<string>('');

  // Derived Students List
  const studentUsers = useMemo(() => {
    return users.filter((u) => u.role === 'STUDENT');
  }, [users]);

  // Available Sessions (API 3) State with Pagination and Debounced Search
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSessions, setAvailableSessions] = useState<Session[]>([]);
  const [totalSessions, setTotalSessions] = useState<number>(0);
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSessionsLoading, setIsSessionsLoading] = useState<boolean>(false);

  // Student Sessions (API 6) State
  const [userSessions, setUserSessions] = useState<UserSessionsResponse | null>(null);
  const [isUserSessionsLoading, setIsUserSessionsLoading] = useState<boolean>(false);

  // Teacher Schedule & Sessions State
  const [teacherSessions, setTeacherSessions] = useState<TeacherSessionsResponse | null>(null);
  const [isTeacherSessionsLoading, setIsTeacherSessionsLoading] = useState<boolean>(false);

  // Admin Platform Overview State
  const [adminData, setAdminData] = useState<AdminOverviewResponse | null>(null);
  const [isAdminDataLoading, setIsAdminDataLoading] = useState<boolean>(false);

  // Dialogs
  const [isCreateSessionOpen, setIsCreateSessionOpen] = useState(false);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [preselectedTeacherId, setPreselectedTeacherId] = useState<string>('');

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState<boolean>(false);
  const [isNotificationsLoading, setIsNotificationsLoading] = useState<boolean>(false);

  // Toast / Snackbar Feedback
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    type: 'success' | 'error' | 'info';
    message: string;
  }>({ open: false, type: 'info', message: '' });

  const showNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setSnackbar({ open: true, type, message });
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications || []);
      setUnreadNotificationsCount(res.unreadCount || 0);
    } catch {
      // background polling
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadNotificationsCount(0);
      return;
    }
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [currentUser, fetchNotifications]);

  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotificationsCount(0);
      showNotification('success', 'All notifications marked as read');
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to mark all as read');
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    try {
      if (!notif.isRead) {
        api.markNotificationRead(notif._id).catch(() => {});
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadNotificationsCount((prev) => Math.max(0, prev - 1));
      }

      // Jump to target module
      if (notif.targetTab === 'schedule') {
        setTabIndex(1);
      } else if (notif.targetTab === 'available') {
        setTabIndex(0);
      } else if (notif.targetTab === 'teachers') {
        setTabIndex(2);
      } else if (notif.targetTab === 'notes' || notif.targetTab === 'videos' || notif.targetTab === 'documents') {
        if (currentUser?.role === 'STUDENT') {
          setTabIndex(0);
        } else if (currentUser?.role === 'TEACHER') {
          setTabIndex(1);
        }
      }

      setIsNotificationDrawerOpen(false);
    } catch (err: any) {
      console.error('Error handling notification click:', err);
    }
  };

  // 1. Initial Client Mount: Check localStorage authentication
  useEffect(() => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
    const stored = getStoredUser();
    const token = getStoredToken();
    setIsImpersonating(isCurrentlyImpersonating());
    if (stored && token) {
      setCurrentUser(stored);
      if (stored.role === 'STUDENT' || stored.role === 'ADMIN' || stored.role === 'SUPER_ADMIN') {
        setActiveUserId(stored._id);
      }
      if (stored.role === 'TEACHER' && stored.teacherId) {
        setPreselectedTeacherId(stored.teacherId);
      }
      // Route to user's default role view
      if (stored.role === 'SUPER_ADMIN' || stored.role === 'ADMIN' || stored.role === 'TEACHER') {
        setTabIndex(1);
      } else {
        setTabIndex(0);
      }
    } else {
      setCurrentUser(null);
    }
    setIsHydrating(false);
  }, []);

  // Listen for concurrent session termination (Security: single active login)
  useEffect(() => {
    const handleTerminated = (e: any) => {
      const msg = e.detail?.message || 'Session ended: This account was signed in from another location.';
      showNotification('error', msg);
      handleLogout();
    };
    window.addEventListener('mentora:session-terminated', handleTerminated);
    return () => window.removeEventListener('mentora:session-terminated', handleTerminated);
  }, [showNotification]);

  // 2. Load Core Users & Teachers ONLY when user is authenticated
  useEffect(() => {
    if (!currentUser) return;

    const loadInitialData = async () => {
      try {
        const [usersList, teachersList] = await Promise.all([api.getUsers(), api.getTeachers()]);
        setUsers(usersList);
        setTeachers(teachersList);

        if (!activeUserId && (currentUser.role === 'STUDENT' || currentUser.role === 'ADMIN')) {
          setActiveUserId(currentUser._id);
        }
      } catch (err: any) {
        showNotification('error', `Failed to load initial data: ${err.message}`);
      }
    };

    loadInitialData();
  }, [currentUser, activeUserId, showNotification]);

  // 3. Fetch Available Sessions with Backend Pagination & Debounced Search (API 3)
  const fetchAvailableSessions = useCallback(
    async (dateStr: string, pageNum: number, limit: number, query: string) => {
      if (!dateStr || !currentUser) return;
      try {
        setIsSessionsLoading(true);
        const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
        const res = await api.getAvailableSessions(targetDate.getTime(), {
          page: pageNum + 1,
          limit,
          search: query || undefined,
        });
        setAvailableSessions(res.sessions || []);
        setTotalSessions(res.pagination?.total ?? res.totalAvailable ?? 0);
      } catch (err: any) {
        showNotification('error', `Could not fetch available slots: ${err.message}`);
      } finally {
        setIsSessionsLoading(false);
      }
    },
    [currentUser, showNotification]
  );

  useEffect(() => {
    if (currentUser && selectedDate) {
      fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
    }
  }, [currentUser, selectedDate, page, rowsPerPage, searchQuery, fetchAvailableSessions]);

  // 4. Fetch Student Sessions (API 6)
  const lastFetchedStudentIdRef = useRef<string>('');
  const fetchUserSessions = useCallback(
    async (userId: string) => {
      if (!userId || !currentUser) return;
      try {
        setIsUserSessionsLoading(true);
        const res = await api.getUserSessions(userId);
        setUserSessions(res);
      } catch (err: any) {
        showNotification('error', `Could not fetch sessions for student: ${err.message}`);
      } finally {
        setIsUserSessionsLoading(false);
      }
    },
    [currentUser, showNotification]
  );

  useEffect(() => {
    if (currentUser && activeUserId && (currentUser.role === 'STUDENT' || currentUser.role === 'ADMIN')) {
      if (lastFetchedStudentIdRef.current === activeUserId) return;
      lastFetchedStudentIdRef.current = activeUserId;
      fetchUserSessions(activeUserId);
    }
  }, [currentUser, activeUserId, fetchUserSessions]);

  // 5. Fetch Teacher Schedule & Sessions (For Teacher Role)
  const lastFetchedTeacherIdRef = useRef<string>('');
  const fetchTeacherSessions = useCallback(
    async (teacherId: string) => {
      if (!teacherId || !currentUser) return;
      try {
        setIsTeacherSessionsLoading(true);
        const res = await api.getTeacherSessions(teacherId);
        setTeacherSessions(res);
      } catch (err: any) {
        showNotification('error', `Could not fetch teacher schedule: ${err.message}`);
      } finally {
        setIsTeacherSessionsLoading(false);
      }
    },
    [currentUser, showNotification]
  );

  useEffect(() => {
    if (currentUser?.role === 'TEACHER') {
      const targetTeacherId = currentUser.teacherId || preselectedTeacherId || (teachers.length > 0 ? teachers[0]._id : '');
      if (targetTeacherId && lastFetchedTeacherIdRef.current !== targetTeacherId) {
        lastFetchedTeacherIdRef.current = targetTeacherId;
        fetchTeacherSessions(targetTeacherId);
      }
    }
  }, [currentUser?.role, currentUser?.teacherId, preselectedTeacherId, teachers, fetchTeacherSessions]);

  // 6. Fetch Admin Platform Overview (For Admin Role)
  const fetchAdminData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'ADMIN') return;
    try {
      setIsAdminDataLoading(true);
      const res = await api.getAdminOverview();
      setAdminData(res);
    } catch (err: any) {
      showNotification('error', `Could not fetch admin overview: ${err.message}`);
    } finally {
      setIsAdminDataLoading(false);
    }
  }, [currentUser, showNotification]);

  useEffect(() => {
    if (currentUser?.role === 'ADMIN') {
      fetchAdminData();
    }
  }, [currentUser, fetchAdminData]);

  // Auth Handlers: Success & Logout
  const handleAuthSuccess = (user: User) => {
    lastFetchedTeacherIdRef.current = '';
    lastFetchedStudentIdRef.current = '';
    setCurrentUser(user);
    setIsImpersonating(isCurrentlyImpersonating());
    if (user.role === 'STUDENT' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      setActiveUserId(user._id);
    } else if (user.role === 'TEACHER' && user.teacherId) {
      setPreselectedTeacherId(user.teacherId);
    }

    // Switch to optimal initial tab for the logged-in role
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'TEACHER') {
      setTabIndex(1);
    } else {
      setTabIndex(0);
    }

    setIsAuthModalOpen(false);
    showNotification('success', `Welcome, ${user.fullName}! Logged in as ${user.role}.`);
  };

  const handleExitImpersonation = () => {
    const restored = api.exitImpersonation();
    if (restored) {
      handleAuthSuccess(restored.user);
      setIsImpersonating(false);
      showNotification('success', `Stealth session closed. Returned to ${restored.user.fullName} (Super Admin).`);
    } else {
      handleLogout();
    }
  };

  const handleLogout = () => {
    // If inside a stealth impersonated account, exiting returns to Super Admin account
    if (isCurrentlyImpersonating()) {
      handleExitImpersonation();
      return;
    }
    lastFetchedTeacherIdRef.current = '';
    lastFetchedStudentIdRef.current = '';
    api.logout(); // Removes token and user from localStorage
    setCurrentUser(null);
    setIsImpersonating(false);
    setActiveUserId('');
    setUserSessions(null);
    setTeacherSessions(null);
    setAdminData(null);
    setTabIndex(0);
    setIsAuthModalOpen(false);
    showNotification('info', 'Logged out successfully. All session tokens removed.');
  };

  // Handler: Book a Session (API 4)
  const handleBookSession = async (sessionId: string) => {
    const bookingUserId = currentUser?.role === 'STUDENT' ? currentUser._id : activeUserId;
    if (!bookingUserId) {
      showNotification('error', 'Please sign in or select an active student first.');
      setIsAuthModalOpen(true);
      return;
    }
    try {
      await api.bookSession(sessionId, bookingUserId);
      showNotification('success', 'Session booked successfully!');
      fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
      fetchUserSessions(bookingUserId);
      if (currentUser?.role === 'ADMIN') fetchAdminData();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to book session');
    }
  };

  // Handler: Complete a Session (API 5)
  const handleCompleteSession = async (sessionId: string) => {
    try {
      await api.completeSession(sessionId);
      showNotification('success', 'Session marked as COMPLETED successfully!');
      if (currentUser?.role === 'TEACHER' && currentUser.teacherId) {
        fetchTeacherSessions(currentUser.teacherId);
      } else if (currentUser?.role === 'ADMIN') {
        fetchAdminData();
      }
      if (activeUserId) {
        fetchUserSessions(activeUserId);
      }
      fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to complete session');
    }
  };

  // Handler: Create Session (API 2)
  const handleCreateSession = async (data: {
    teacherId: string;
    startTime: string;
    endTime: string;
  }) => {
    try {
      await api.createSession(data);
      showNotification('success', 'New availability slot created successfully!');
      fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
      if (currentUser?.role === 'TEACHER' && currentUser.teacherId) {
        fetchTeacherSessions(currentUser.teacherId);
      }
      if (currentUser?.role === 'ADMIN') {
        fetchAdminData();
      }
    } catch (err: any) {
      throw err;
    }
  };

  // Handler: Create User (API 1 - Teacher & Admin only)
  const handleCreateUser = async (data: {
    fullName: string;
    email: string;
    phone: string;
  }): Promise<User> => {
    if (currentUser?.role === 'STUDENT') {
      showNotification('error', 'RBAC Restriction: Students cannot register new students. Only Teachers and Admins have access.');
      throw new Error('Access denied: Students cannot register new students.');
    }
    try {
      const newUser = await api.createUser(data);
      showNotification('success', `Student '${newUser.fullName}' registered successfully!`);
      setUsers((prev) => [newUser, ...prev]);
      setActiveUserId(newUser._id);
      if (currentUser?.role === 'ADMIN') {
        fetchAdminData();
      }
      return newUser;
    } catch (err: any) {
      throw err;
    }
  };

  // Dynamic Tab 1 Label & Icon based on Active Role
  const getDashboardTabInfo = () => {
    if (currentUser?.role === 'SUPER_ADMIN') {
      return {
        label: 'Super Admin Center (Multi-Org Governance)',
        icon: <SecurityIcon fontSize="small" />,
      };
    }
    if (currentUser?.role === 'ADMIN') {
      return {
        label: `School Admin (${adminData?.metrics.totalSessions || 0} Sessions)`,
        icon: <AdminIcon fontSize="small" />,
      };
    }
    if (currentUser?.role === 'TEACHER') {
      return {
        label: `Teacher Schedule (${teacherSessions?.metrics.totalBooked || 0} Booked)`,
        icon: <TeacherIcon fontSize="small" />,
      };
    }
    return {
      label: `My Learning Schedule (${userSessions?.upcomingSessions?.length || 0})`,
      icon: <DashboardIcon fontSize="small" />,
    };
  };

  // -------------------------------------------------------------
  // AUTHENTICATION GATE:
  // If hydrating, display a clean splash screen.
  // If not logged in, display the dedicated full-screen Login/Register Screen!
  // -------------------------------------------------------------
  if (isHydrating) {
    return (
      <ThemeProvider theme={activeTheme}>
        <CssBaseline />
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
              boxShadow: '0 8px 16px rgba(15, 23, 42, 0.15)',
            }}
          >
            <SchoolIcon sx={{ fontSize: 28 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
            Mentora Platform
          </Typography>
          <CircularProgress size={24} sx={{ color: 'primary.main' }} />
        </Box>
      </ThemeProvider>
    );
  }

  // Not authenticated: Show ONLY the dedicated login & registration page
  if (!currentUser) {
    return (
      <ThemeProvider theme={activeTheme}>
        <CssBaseline />
        <MuiAuthScreen
          onAuthSuccess={handleAuthSuccess}
          themeMode={themeMode}
          onToggleTheme={toggleThemeMode}
        />
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            severity={snackbar.type}
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            sx={{ width: '100%', boxShadow: 3 }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </ThemeProvider>
    );
  }

  const dashboardTabInfo = getDashboardTabInfo();

  // Authenticated User: Render Full Application with DRM Content Protection
  return (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      <AntiScreenshotProtection currentUser={currentUser}>
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          {/* Stealth Impersonation Persistent Return Bar */}
          {isImpersonating && (
            <Box
              sx={{
                bgcolor: '#0f172a',
                color: '#ffffff',
                py: 1,
                px: { xs: 2, sm: 3 },
                borderBottom: '2px solid #f59e0b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
                position: 'sticky',
                top: 0,
                zIndex: 1200,
                boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap' }}>
                <Chip
                  icon={<SecurityIcon sx={{ fontSize: '13px !important', color: '#000 !important' }} />}
                  label="STEALTH DIRECT LOGIN ACTIVE"
                  size="small"
                  sx={{ bgcolor: '#f59e0b', color: '#000', fontWeight: 800, fontSize: '0.68rem', height: 22 }}
                />
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.82rem' }}>
                  You are viewing the platform as <strong>{currentUser.fullName}</strong> ({currentUser.role} • {currentUser.organization || 'General'}). No user activity is recorded.
                </Typography>
              </Box>
              <Button
                size="small"
                variant="contained"
                onClick={handleExitImpersonation}
                sx={{
                  fontWeight: 800,
                  textTransform: 'none',
                  py: 0.3,
                  px: 1.8,
                  fontSize: '0.75rem',
                  borderRadius: 1.5,
                  bgcolor: '#f59e0b',
                  color: '#0f172a',
                  '&:hover': { bgcolor: '#d97706', color: '#ffffff' },
                }}
              >
                🔙 Exit Stealth & Return to Super Admin
              </Button>
            </Box>
          )}

          {/* Top Navbar with RBAC */}
          <MuiNavbar
            users={users}
            currentUser={currentUser}
            activeUserId={activeUserId}
            onUserChange={(id) => setActiveUserId(id)}
            onOpenCreateSession={() => {
              if (currentUser?.role === 'TEACHER' && currentUser.teacherId) {
                setPreselectedTeacherId(currentUser.teacherId);
              } else {
                setPreselectedTeacherId('');
              }
              setIsCreateSessionOpen(true);
            }}
            onOpenCreateUser={() => setIsCreateUserOpen(true)}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onLogout={handleLogout}
            isImpersonating={isImpersonating}
            onExitImpersonation={handleExitImpersonation}
            unreadNotificationsCount={unreadNotificationsCount}
            onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
            themeMode={themeMode}
            onToggleTheme={toggleThemeMode}
          />

        {/* 72-Hour Student Trial Countdown Banner */}
        {currentUser?.isTrial && <TrialBanner currentUser={currentUser} />}

        {/* Tab Navigation */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Container maxWidth="lg">
            <Tabs
              value={tabIndex}
              onChange={(_, val) => setTabIndex(val)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{ minHeight: 48 }}
            >
              <Tab
                icon={<EventAvailableIcon fontSize="small" />}
                iconPosition="start"
                label={`Available Sessions (${totalSessions})`}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }}
              />
              <Tab
                icon={dashboardTabInfo.icon}
                iconPosition="start"
                label={dashboardTabInfo.label}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }}
              />
              <Tab
                icon={<SchoolIcon fontSize="small" />}
                iconPosition="start"
                label={`Students Directory (${studentUsers.length})`}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }}
              />
              <Tab
                icon={<PeopleIcon fontSize="small" />}
                iconPosition="start"
                label={`Teachers Directory (${teachers.length})`}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' }}
              />
            </Tabs>
          </Container>
        </Box>

        {/* Main Body */}
        <Container maxWidth="lg" sx={{ py: 4, flex: 1 }}>
          {/* Tab 0: Available Sessions (API 3 & API 4) */}
          {tabIndex === 0 && (
            <MuiAvailableSessionsTable
              sessions={availableSessions}
              totalSessions={totalSessions}
              selectedDate={selectedDate}
              onDateChange={(newDate) => {
                setSelectedDate(newDate);
                setPage(0);
              }}
              page={page}
              rowsPerPage={rowsPerPage}
              onPageChange={(newPage) => setPage(newPage)}
              onRowsPerPageChange={(newRows) => {
                setRowsPerPage(newRows);
                setPage(0);
              }}
              searchQuery={searchQuery}
              onSearchChange={(q) => {
                setSearchQuery(q);
                setPage(0);
              }}
              activeUser={users.find((u) => u._id === activeUserId) || currentUser}
              currentUser={currentUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onBookSession={handleBookSession}
              onRefresh={() => fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery)}
              isLoading={isSessionsLoading}
            />
          )}

          {/* Tab 1: Role-Specific Dedicated Dashboards */}
          {tabIndex === 1 && (
            <>
              {currentUser?.role === 'SUPER_ADMIN' ? (
                /* SUPER ADMIN COMMAND CENTER */
                <MuiSuperAdminDashboard
                  currentUser={currentUser}
                  onRefreshAll={() => {
                    fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
                  }}
                  onAuthSuccess={handleAuthSuccess}
                />
              ) : currentUser?.role === 'TEACHER' ? (
                /* TEACHER DASHBOARD */
                <MuiTeacherDashboard
                  teacherData={teacherSessions}
                  currentUser={currentUser}
                  onOpenScheduleSlot={() => {
                    if (currentUser.teacherId) setPreselectedTeacherId(currentUser.teacherId);
                    setIsCreateSessionOpen(true);
                  }}
                  onCompleteSession={handleCompleteSession}
                  onRefresh={() => {
                    if (currentUser.teacherId) fetchTeacherSessions(currentUser.teacherId);
                  }}
                  isLoading={isTeacherSessionsLoading}
                />
              ) : currentUser?.role === 'ADMIN' ? (
                /* ADMIN DASHBOARD */
                <MuiAdminDashboard
                  adminData={adminData}
                  currentUser={currentUser}
                  onOpenCreateSession={() => {
                    setPreselectedTeacherId('');
                    setIsCreateSessionOpen(true);
                  }}
                  onOpenCreateUser={() => setIsCreateUserOpen(true)}
                  onRefresh={fetchAdminData}
                  isLoading={isAdminDataLoading}
                />
              ) : (
                /* STUDENT DASHBOARD */
                <MuiStudentDashboard
                  userSessions={userSessions}
                  currentUser={currentUser}
                  onExploreAvailableSlots={() => setTabIndex(0)}
                  isLoading={isUserSessionsLoading}
                />
              )}
            </>
          )}

          {/* Tab 2: Students Directory */}
          {tabIndex === 2 && (
            <MuiStudentTable
              students={studentUsers}
              currentUser={currentUser}
              onStudentEnrolled={async () => {
                try {
                  const refreshedUsers = await api.getUsers();
                  setUsers(refreshedUsers);
                  showNotification('success', 'Student directory updated successfully!');
                } catch (err: any) {
                  showNotification('error', err.message || 'Failed to refresh student list');
                }
              }}
            />
          )}

          {/* Tab 3: Teachers Directory */}
          {tabIndex === 3 && (
            <MuiTeacherTable
              teachers={teachers}
              currentUser={currentUser}
              onScheduleForTeacher={(teacherId) => {
                setPreselectedTeacherId(teacherId);
                setIsCreateSessionOpen(true);
              }}
              onTeacherCreated={async () => {
                try {
                  const refreshed = await api.getTeachers();
                  setTeachers(refreshed);
                  showNotification('success', 'New teacher profile registered successfully!');
                } catch (err: any) {
                  showNotification('error', err.message || 'Failed to refresh teacher list');
                }
              }}
            />
          )}
        </Container>

        {/* Footer */}
        <Box
          component="footer"
          sx={{
            py: 2.5,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            textAlign: 'center',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Mentora • Enterprise Teacher Session
          </Typography>
        </Box>

        {/* Dialogs */}
        <MuiAuthModal
          open={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />

        <MuiCreateSessionDialog
          open={isCreateSessionOpen}
          onClose={() => setIsCreateSessionOpen(false)}
          teachers={teachers}
          defaultTeacherId={preselectedTeacherId}
          onSubmit={handleCreateSession}
        />

        <MuiCreateUserDialog
          open={isCreateUserOpen}
          onClose={() => setIsCreateUserOpen(false)}
          onSubmit={handleCreateUser}
        />

          {/* Feedback Snackbar */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={4000}
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <Alert
              severity={snackbar.type}
              onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
              sx={{ width: '100%', boxShadow: 3 }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>

          {/* Real-Time Notification Center Drawer */}
          <MuiNotificationDrawer
            open={isNotificationDrawerOpen}
            onClose={() => setIsNotificationDrawerOpen(false)}
            notifications={notifications}
            unreadCount={unreadNotificationsCount}
            isLoading={isNotificationsLoading}
            onMarkAllAsRead={handleMarkAllNotificationsRead}
            onNotificationClick={handleNotificationClick}
          />

          {/* AI Study Assistant Chatbot (Floating Bottom Right) */}
          <MuiStudentStudyChatbot currentUser={currentUser} />
        </Box>
      </AntiScreenshotProtection>
    </ThemeProvider>
  );
}
