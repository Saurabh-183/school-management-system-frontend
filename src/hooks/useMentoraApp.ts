'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function useMentoraApp() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('mentora_theme_mode') : null;
    const initialMode: ThemeMode =
      saved === 'dark' || saved === 'light'
        ? saved
        : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-theme', initialMode);
    Promise.resolve().then(() => {
      setThemeMode(initialMode);
    });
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

  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isImpersonating, setIsImpersonating] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [tabIndex, setTabIndex] = useState<number>(0);

  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [activeUserId, setActiveUserId] = useState<string>('');

  const studentUsers = useMemo(() => users.filter((u) => u.role === 'STUDENT'), [users]);

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSessions, setAvailableSessions] = useState<Session[]>([]);
  const [totalSessions, setTotalSessions] = useState<number>(0);
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSessionsLoading, setIsSessionsLoading] = useState<boolean>(false);

  const [userSessions, setUserSessions] = useState<UserSessionsResponse | null>(null);
  const [isUserSessionsLoading, setIsUserSessionsLoading] = useState<boolean>(false);

  const [teacherSessions, setTeacherSessions] = useState<TeacherSessionsResponse | null>(null);
  const [isTeacherSessionsLoading, setIsTeacherSessionsLoading] = useState<boolean>(false);

  const [adminData, setAdminData] = useState<AdminOverviewResponse | null>(null);
  const [isAdminDataLoading, setIsAdminDataLoading] = useState<boolean>(false);

  const [isCreateSessionOpen, setIsCreateSessionOpen] = useState<boolean>(false);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState<boolean>(false);
  const [preselectedTeacherId, setPreselectedTeacherId] = useState<string>('');

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState<boolean>(false);
  const [isNotificationsLoading] = useState<boolean>(false);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    type: 'success' | 'error' | 'info';
    message: string;
  }>({ open: false, type: 'info', message: '' });

  const showNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setSnackbar({ open: true, type, message });
  }, []);

  const lastFetchedStudentIdRef = useRef<string>('');
  const lastFetchedTeacherIdRef = useRef<string>('');

  const handleLogout = useCallback(() => {
    if (isCurrentlyImpersonating()) {
      const restored = api.exitImpersonation();
      if (restored) {
        lastFetchedTeacherIdRef.current = '';
        lastFetchedStudentIdRef.current = '';
        setCurrentUser(restored.user);
        setIsImpersonating(false);
        setTabIndex(1);
        showNotification('success', `Returned to ${restored.user.fullName} (Super Admin).`);
        return;
      }
    }
    lastFetchedTeacherIdRef.current = '';
    lastFetchedStudentIdRef.current = '';
    api.logout();
    setCurrentUser(null);
    setIsImpersonating(false);
    setActiveUserId('');
    setUserSessions(null);
    setTeacherSessions(null);
    setAdminData(null);
    setNotifications([]);
    setUnreadNotificationsCount(0);
    setTabIndex(0);
    setIsAuthModalOpen(false);
    showNotification('info', 'Logged out successfully.');
  }, [showNotification]);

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
      return;
    }
    const initialTimer = setTimeout(() => {
      void fetchNotifications();
    }, 0);
    const interval = setInterval(() => {
      void fetchNotifications();
    }, 20000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [currentUser, fetchNotifications]);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotificationsCount(0);
      showNotification('success', 'All notifications marked as read');
    } catch (err: unknown) {
      showNotification('error', getErrorMessage(err, 'Failed to mark all as read'));
    }
  }, [showNotification]);

  const handleNotificationClick = useCallback(
    async (notif: AppNotification) => {
      if (!notif.isRead) {
        api.markNotificationRead(notif._id).catch(() => {});
        setNotifications((prev) => prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n)));
        setUnreadNotificationsCount((prev) => Math.max(0, prev - 1));
      }

      if (notif.targetTab === 'schedule') {
        setTabIndex(1);
      } else if (notif.targetTab === 'available') {
        setTabIndex(0);
      } else if (notif.targetTab === 'teachers') {
        setTabIndex(3);
      } else if (notif.targetTab === 'grades' || notif.targetTab === 'fees') {
        setTabIndex(5);
      }
      setIsNotificationDrawerOpen(false);
    },
    []
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      setSelectedDate(new Date().toISOString().split('T')[0]);
      const stored = getStoredUser();
      const token = getStoredToken();
      setIsImpersonating(isCurrentlyImpersonating());
      if (stored && token) {
        setCurrentUser(stored);
        if (stored.role === 'STUDENT' || stored.role === 'ADMIN' || stored.role === 'SUPER_ADMIN' || stored.role === 'PRINCIPAL') {
          setActiveUserId(stored._id);
        }
        if (stored.role === 'TEACHER' && stored.teacherId) {
          setPreselectedTeacherId(stored.teacherId);
        }
        setTabIndex(stored.role === 'STUDENT' ? 0 : 1);
      }
      setIsHydrating(false);
    });
  }, []);

  useEffect(() => {
    const handleTerminated = (e: Event) => {
      const customErr = e as CustomEvent<{ message?: string }>;
      showNotification('error', customErr.detail?.message || 'Session ended: Signed in from another location.');
      handleLogout();
    };
    window.addEventListener('mentora:session-terminated', handleTerminated);
    return () => window.removeEventListener('mentora:session-terminated', handleTerminated);
  }, [showNotification, handleLogout]);

  const refreshCoreDirectories = useCallback(async () => {
    if (!currentUser) return;
    try {
      const [usersList, teachersList] = await Promise.all([api.getUsers(), api.getTeachers()]);
      setUsers(usersList);
      setTeachers(teachersList);
      if (!activeUserId && (currentUser.role === 'STUDENT' || currentUser.role === 'ADMIN' || currentUser.role === 'PRINCIPAL')) {
        setActiveUserId(currentUser._id);
      }
    } catch (err: unknown) {
      showNotification('error', `Failed to load directories: ${getErrorMessage(err, 'Unknown error')}`);
    }
  }, [currentUser, activeUserId, showNotification]);

  useEffect(() => {
    void Promise.resolve().then(() => refreshCoreDirectories());
  }, [refreshCoreDirectories]);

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
      } catch (err: unknown) {
        showNotification('error', `Could not fetch available slots: ${getErrorMessage(err, 'Unknown error')}`);
      } finally {
        setIsSessionsLoading(false);
      }
    },
    [currentUser, showNotification]
  );

  useEffect(() => {
    if (currentUser && selectedDate) {
      void Promise.resolve().then(() =>
        fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery)
      );
    }
  }, [currentUser, selectedDate, page, rowsPerPage, searchQuery, fetchAvailableSessions]);

  const fetchUserSessions = useCallback(
    async (userId: string) => {
      if (!userId || !currentUser) return;
      try {
        setIsUserSessionsLoading(true);
        const res = await api.getUserSessions(userId);
        setUserSessions(res);
      } catch (err: unknown) {
        showNotification('error', `Could not fetch student sessions: ${getErrorMessage(err, 'Unknown error')}`);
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

  const fetchTeacherSessions = useCallback(
    async (teacherId: string) => {
      if (!teacherId || !currentUser) return;
      try {
        setIsTeacherSessionsLoading(true);
        const res = await api.getTeacherSessions(teacherId);
        setTeacherSessions(res);
      } catch (err: unknown) {
        showNotification('error', `Could not fetch teacher schedule: ${getErrorMessage(err, 'Unknown error')}`);
      } finally {
        setIsTeacherSessionsLoading(false);
      }
    },
    [currentUser, showNotification]
  );

  useEffect(() => {
    if (currentUser?.role === 'TEACHER') {
      const targetTeacherId = currentUser.teacherId || preselectedTeacherId || (teachers[0]?._id ?? '');
      if (targetTeacherId && lastFetchedTeacherIdRef.current !== targetTeacherId) {
        lastFetchedTeacherIdRef.current = targetTeacherId;
        fetchTeacherSessions(targetTeacherId);
      }
    }
  }, [currentUser?.role, currentUser?.teacherId, preselectedTeacherId, teachers, fetchTeacherSessions]);

  const fetchAdminData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'ADMIN') return;
    try {
      setIsAdminDataLoading(true);
      const res = await api.getAdminOverview();
      setAdminData(res);
    } catch (err: unknown) {
      showNotification('error', `Could not fetch admin overview: ${getErrorMessage(err, 'Unknown error')}`);
    } finally {
      setIsAdminDataLoading(false);
    }
  }, [currentUser, showNotification]);

  useEffect(() => {
    if (currentUser?.role === 'ADMIN') {
      void Promise.resolve().then(() => fetchAdminData());
    }
  }, [currentUser, fetchAdminData]);

  const handleAuthSuccess = useCallback(
    (user: User) => {
      lastFetchedTeacherIdRef.current = '';
      lastFetchedStudentIdRef.current = '';
      setCurrentUser(user);
      setIsImpersonating(isCurrentlyImpersonating());
      if (user.role === 'STUDENT' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'PRINCIPAL') {
        setActiveUserId(user._id);
      } else if (user.role === 'TEACHER' && user.teacherId) {
        setPreselectedTeacherId(user.teacherId);
      }
      setTabIndex(user.role === 'STUDENT' ? 0 : 1);
      setIsAuthModalOpen(false);
      showNotification('success', `Welcome, ${user.fullName}! Signed in as ${user.role}.`);
    },
    [showNotification]
  );

  const handleBookSession = useCallback(
    async (sessionId: string) => {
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
      } catch (err: unknown) {
        showNotification('error', getErrorMessage(err, 'Booking failed'));
      }
    },
    [currentUser, activeUserId, selectedDate, page, rowsPerPage, searchQuery, fetchAvailableSessions, fetchUserSessions, fetchAdminData, showNotification]
  );

  const handleCompleteSession = useCallback(
    async (sessionId: string) => {
      try {
        await api.completeSession(sessionId);
        showNotification('success', 'Session marked as completed!');
        if (currentUser?.role === 'TEACHER' && currentUser.teacherId) {
          fetchTeacherSessions(currentUser.teacherId);
        }
        if (currentUser?.role === 'ADMIN') fetchAdminData();
        if (activeUserId) fetchUserSessions(activeUserId);
      } catch (err: unknown) {
        showNotification('error', getErrorMessage(err, 'Failed to complete session'));
      }
    },
    [currentUser, activeUserId, fetchTeacherSessions, fetchAdminData, fetchUserSessions, showNotification]
  );

  const handleCreateSession = useCallback(
    async (data: { teacherId: string; startTime: string; endTime: string }) => {
      try {
        await api.createSession(data);
        showNotification('success', 'New time slot published!');
        setIsCreateSessionOpen(false);
        fetchAvailableSessions(selectedDate, page, rowsPerPage, searchQuery);
        if (currentUser?.role === 'TEACHER' && currentUser.teacherId) {
          fetchTeacherSessions(currentUser.teacherId);
        }
        if (currentUser?.role === 'ADMIN') fetchAdminData();
      } catch (err: unknown) {
        showNotification('error', getErrorMessage(err, 'Failed to create slot'));
      }
    },
    [currentUser, selectedDate, page, rowsPerPage, searchQuery, fetchAvailableSessions, fetchTeacherSessions, fetchAdminData, showNotification]
  );

  const handleCreateUser = useCallback(
    async (data: { fullName: string; email: string; phone: string }): Promise<User> => {
      try {
        const created = await api.createUser(data);
        setUsers((prev) => [created, ...prev]);
        setIsCreateUserOpen(false);
        showNotification('success', `Student ${created.fullName} registered.`);
        return created;
      } catch (err: unknown) {
        const msg = getErrorMessage(err, 'Failed to register student');
        showNotification('error', msg);
        throw new Error(msg);
      }
    },
    [showNotification]
  );

  return {
    themeMode,
    toggleThemeMode,
    activeTheme,
    isHydrating,
    currentUser,
    isImpersonating,
    isAuthModalOpen,
    setIsAuthModalOpen,
    tabIndex,
    setTabIndex,
    users,
    setUsers,
    teachers,
    setTeachers,
    studentUsers,
    activeUserId,
    setActiveUserId,
    selectedDate,
    setSelectedDate,
    availableSessions,
    totalSessions,
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    searchQuery,
    setSearchQuery,
    isSessionsLoading,
    userSessions,
    isUserSessionsLoading,
    teacherSessions,
    isTeacherSessionsLoading,
    adminData,
    isAdminDataLoading,
    isCreateSessionOpen,
    setIsCreateSessionOpen,
    isCreateUserOpen,
    setIsCreateUserOpen,
    preselectedTeacherId,
    setPreselectedTeacherId,
    notifications,
    unreadNotificationsCount,
    isNotificationDrawerOpen,
    setIsNotificationDrawerOpen,
    isNotificationsLoading,
    snackbar,
    setSnackbar,
    showNotification,
    refreshCoreDirectories,
    fetchAvailableSessions,
    fetchTeacherSessions,
    fetchAdminData,
    handleAuthSuccess,
    handleLogout,
    handleMarkAllNotificationsRead,
    handleNotificationClick,
    handleBookSession,
    handleCompleteSession,
    handleCreateSession,
    handleCreateUser,
  };
}
