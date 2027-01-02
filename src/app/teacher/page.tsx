'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import {
  Assessment as GradesIcon,
  Assignment as CourseworkIcon,
  EventBusy as LeaveIcon,
  EventNote as ScheduleIcon,
  FactCheck as AttendanceIcon,
  Grading as MarksGridIcon,
} from '@mui/icons-material';
import { api } from '@/lib/api';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { useAppContext } from '@/components/providers/AppProviders';
import { MuiTeacherDashboard } from '@/components/mui/MuiTeacherDashboard';
import { MuiTeacherAttendanceSheet } from '@/components/erp/MuiTeacherAttendanceSheet';
import { MuiLeaveRequestPanel } from '@/components/erp/MuiLeaveRequestPanel';
import { MuiGradesFeesPanel } from '@/components/erp/MuiGradesFeesPanel';
import { MuiTeacherMarksGrid } from '@/components/erp/MuiTeacherMarksGrid';
import { MuiTeacherCourseworkPanel } from '@/components/erp/MuiTeacherCourseworkPanel';
import { MuiCreateSessionDialog } from '@/components/mui/MuiCreateSessionDialog';

export default function TeacherPage() {
  const queryClient = useQueryClient();
  const { currentUser, notify } = useAppContext();

  const [tab, setTab] = useState(0);
  const [createSessionOpen, setCreateSessionOpen] = useState(false);

  const teachersQuery = useQuery({
    queryKey: ['teachers', currentUser?.schoolId],
    queryFn: () => api.getTeachers(),
    enabled: Boolean(currentUser),
  });

  const usersQuery = useQuery({
    queryKey: ['users', currentUser?.schoolId],
    queryFn: () => api.getUsers(),
    enabled: Boolean(currentUser),
  });

  const targetTeacherId = currentUser?.teacherId || teachersQuery.data?.[0]?._id || '';

  const teacherSessionsQuery = useQuery({
    queryKey: ['teacher-sessions', targetTeacherId],
    queryFn: () => api.getTeacherSessions(targetTeacherId),
    enabled: Boolean(targetTeacherId),
  });

  const students = useMemo(
    () => (usersQuery.data || []).filter((u) => u.role === 'STUDENT'),
    [usersQuery.data]
  );
  const teachers = teachersQuery.data || [];

  return (
    <RoleGuardShell
      allowedRoles={['TEACHER', 'ADMIN', 'PRINCIPAL', 'SUPER_ADMIN']}
      onOpenCreateSession={() => setCreateSessionOpen(true)}
    >
      {currentUser && (
        <Box className="flex flex-col gap-4">
          <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
            <Tabs value={tab} onChange={(_, val) => setTab(val)} variant="scrollable" scrollButtons="auto">
              <Tab icon={<ScheduleIcon fontSize="small" />} iconPosition="start" label="My Teaching Schedule" />
              <Tab icon={<AttendanceIcon fontSize="small" />} iconPosition="start" label="1-Click Attendance Sheet" />
              <Tab icon={<LeaveIcon fontSize="small" />} iconPosition="start" label="Leave Requests" />
              <Tab icon={<GradesIcon fontSize="small" />} iconPosition="start" label="Grades & Announcements" />
              <Tab icon={<MarksGridIcon fontSize="small" />} iconPosition="start" label="Marks Entry Grid" />
              <Tab icon={<CourseworkIcon fontSize="small" />} iconPosition="start" label="Coursework & Messages" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <MuiTeacherDashboard
              teacherData={teacherSessionsQuery.data || null}
              currentUser={currentUser}
              onOpenScheduleSlot={() => setCreateSessionOpen(true)}
              onCompleteSession={async (sessionId) => {
                await api.completeSession(sessionId);
                notify('success', 'Session marked as completed.');
                await queryClient.invalidateQueries({ queryKey: ['teacher-sessions'] });
              }}
              onRefresh={() => {
                void teacherSessionsQuery.refetch();
              }}
              isLoading={teacherSessionsQuery.isLoading}
            />
          )}

          {tab === 1 && <MuiTeacherAttendanceSheet students={students} />}

          {tab === 2 && <MuiLeaveRequestPanel currentUser={currentUser} />}

          {tab === 3 && <MuiGradesFeesPanel currentUser={currentUser} students={students} />}

          {tab === 4 && <MuiTeacherMarksGrid students={students} />}

          {tab === 5 && <MuiTeacherCourseworkPanel />}

          <MuiCreateSessionDialog
            open={createSessionOpen}
            onClose={() => setCreateSessionOpen(false)}
            teachers={teachers}
            defaultTeacherId={targetTeacherId}
            onSubmit={async (payload) => {
              await api.createSession(payload);
              notify('success', 'Mentorship session scheduled.');
              await queryClient.invalidateQueries({ queryKey: ['teacher-sessions'] });
            }}
          />
        </Box>
      )}
    </RoleGuardShell>
  );
}
