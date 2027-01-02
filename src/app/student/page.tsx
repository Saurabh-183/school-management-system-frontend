'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import {
  Assessment as GradesIcon,
  Assignment as AssignmentIcon,
  Dashboard as ScheduleIcon,
  EventAvailable as BookIcon,
  EventBusy as LeaveIcon,
  FactCheck as AttendanceIcon,
} from '@mui/icons-material';
import { api } from '@/lib/api';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { useAppContext } from '@/components/providers/AppProviders';
import { MuiAvailableSessionsTable } from '@/components/mui/MuiAvailableSessionsTable';
import { MuiStudentDashboard } from '@/components/mui/MuiStudentDashboard';
import { MuiAcademicsPanel } from '@/components/erp/MuiAcademicsPanel';
import { MuiGradesFeesPanel } from '@/components/erp/MuiGradesFeesPanel';
import { MuiLeaveRequestPanel } from '@/components/erp/MuiLeaveRequestPanel';
import { MuiStudentAssignmentsAndViewer } from '@/components/erp/MuiStudentAssignmentsAndViewer';
import { MuiStudentStudyChatbot } from '@/components/chatbot/MuiStudentStudyChatbot';

export default function StudentPage() {
  const queryClient = useQueryClient();
  const { currentUser, notify } = useAppContext();

  const [tab, setTab] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

  const availableQuery = useQuery({
    queryKey: ['available-sessions', selectedDate, page, rowsPerPage, searchQuery, currentUser?.schoolId],
    queryFn: () => {
      const targetIso = selectedDate
        ? `${selectedDate}T00:00:00.000Z`
        : new Date().toISOString();
      return api.getAvailableSessions(targetIso, {
        page: page + 1,
        limit: rowsPerPage,
        search: searchQuery.trim() || undefined,
      });
    },
    enabled: Boolean(currentUser),
  });

  const mySessionsQuery = useQuery({
    queryKey: ['student-sessions', currentUser?._id],
    queryFn: () => api.getUserSessions(currentUser!._id),
    enabled: Boolean(currentUser?._id),
  });

  const availableSessions = availableQuery.data?.sessions || [];
  const totalSessions = availableQuery.data?.totalAvailable || 0;

  return (
    <RoleGuardShell allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
      {currentUser && (
        <Box className="flex flex-col gap-4">
          <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
            <Tabs value={tab} onChange={(_, val) => setTab(val)} variant="scrollable" scrollButtons="auto">
              <Tab icon={<ScheduleIcon fontSize="small" />} iconPosition="start" label="My Learning Schedule" />
              <Tab icon={<BookIcon fontSize="small" />} iconPosition="start" label={`Available Sessions (${totalSessions})`} />
              <Tab icon={<AttendanceIcon fontSize="small" />} iconPosition="start" label="Attendance & Subjects" />
              <Tab icon={<LeaveIcon fontSize="small" />} iconPosition="start" label="Leave Requests" />
              <Tab icon={<GradesIcon fontSize="small" />} iconPosition="start" label="Grades, Fees & Notices" />
              <Tab icon={<AssignmentIcon fontSize="small" />} iconPosition="start" label="Assignments, Resources & Report Cards" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <MuiStudentDashboard
              userSessions={mySessionsQuery.data || null}
              currentUser={currentUser}
              onExploreAvailableSlots={() => setTab(1)}
              isLoading={mySessionsQuery.isLoading}
            />
          )}

          {tab === 1 && (
            <MuiAvailableSessionsTable
              sessions={availableSessions}
              totalSessions={totalSessions}
              selectedDate={selectedDate}
              onDateChange={(d) => {
                setSelectedDate(d);
                setPage(0);
              }}
              page={page}
              rowsPerPage={rowsPerPage}
              onPageChange={(p) => setPage(p)}
              onRowsPerPageChange={(r) => {
                setRowsPerPage(r);
                setPage(0);
              }}
              searchQuery={searchQuery}
              onSearchChange={(q) => {
                setSearchQuery(q);
                setPage(0);
              }}
              activeUser={currentUser}
              currentUser={currentUser}
              onOpenAuthModal={() => undefined}
              onBookSession={async (sessionId) => {
                await api.bookSession(sessionId, currentUser._id);
                notify('success', 'Session booked successfully.');
                await Promise.all([
                  queryClient.invalidateQueries({ queryKey: ['available-sessions'] }),
                  queryClient.invalidateQueries({ queryKey: ['student-sessions'] }),
                ]);
              }}
              onRefresh={() => {
                void availableQuery.refetch();
              }}
              isLoading={availableQuery.isLoading}
            />
          )}

          {tab === 2 && (
            <MuiAcademicsPanel currentUser={currentUser} teachers={[]} students={[currentUser]} />
          )}

          {tab === 3 && <MuiLeaveRequestPanel currentUser={currentUser} />}

          {tab === 4 && <MuiGradesFeesPanel currentUser={currentUser} students={[currentUser]} />}

          {tab === 5 && <MuiStudentAssignmentsAndViewer currentUser={currentUser} />}

          <MuiStudentStudyChatbot currentUser={currentUser} />
        </Box>
      )}
    </RoleGuardShell>
  );
}
