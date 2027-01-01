'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import {
  CalendarViewWeek as TimetableIcon,
  Class as ClassesIcon,
  Dashboard as OverviewIcon,
  FactCheck as AttendanceIcon,
  GridView as MatrixIcon,
  People as PeopleIcon,
  UploadFile as CsvIcon,
} from '@mui/icons-material';
import { api } from '@/lib/api';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { useAppContext } from '@/components/providers/AppProviders';
import { MuiAdminDashboard } from '@/components/mui/MuiAdminDashboard';
import { MuiClassSectionsSetup } from '@/components/erp/MuiClassSectionsSetup';
import { MuiSubjectMatrixSetup } from '@/components/erp/MuiSubjectMatrixSetup';
import { MuiCsvImportWizard } from '@/components/erp/MuiCsvImportWizard';
import { MuiWeeklyTimetableBuilder } from '@/components/erp/MuiWeeklyTimetableBuilder';
import { MuiStudentTable } from '@/components/mui/MuiStudentTable';
import { MuiTeacherTable } from '@/components/mui/MuiTeacherTable';
import { MuiAcademicsPanel } from '@/components/erp/MuiAcademicsPanel';
import { MuiGradesFeesPanel } from '@/components/erp/MuiGradesFeesPanel';
import { MuiCreateSessionDialog } from '@/components/mui/MuiCreateSessionDialog';
import { MuiCreateUserDialog } from '@/components/mui/MuiCreateUserDialog';

export default function AdminPage() {
  const queryClient = useQueryClient();
  const { currentUser, notify } = useAppContext();

  const [tab, setTab] = useState(0);
  const [createSessionOpen, setCreateSessionOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [preselectedTeacherId, setPreselectedTeacherId] = useState('');

  const adminQuery = useQuery({
    queryKey: ['admin-overview', currentUser?.schoolId],
    queryFn: () => api.getAdminOverview(),
    enabled: Boolean(currentUser),
  });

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

  const teachers = teachersQuery.data || [];
  const students = useMemo(
    () => (usersQuery.data || []).filter((u) => u.role === 'STUDENT'),
    [usersQuery.data]
  );

  const refreshDirectories = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] }),
      queryClient.invalidateQueries({ queryKey: ['teachers'] }),
      queryClient.invalidateQueries({ queryKey: ['users'] }),
    ]);
  };

  return (
    <RoleGuardShell
      allowedRoles={['ADMIN', 'PRINCIPAL', 'SUPER_ADMIN']}
      onOpenCreateSession={() => {
        setPreselectedTeacherId('');
        setCreateSessionOpen(true);
      }}
      onOpenCreateUser={() => setCreateUserOpen(true)}
    >
      {currentUser && (
        <Box className="flex flex-col gap-4">
          <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
            <Tabs value={tab} onChange={(_, val) => setTab(val)} variant="scrollable" scrollButtons="auto">
              <Tab icon={<OverviewIcon fontSize="small" />} iconPosition="start" label="Admin Overview" />
              <Tab icon={<ClassesIcon fontSize="small" />} iconPosition="start" label="Academic Years & Sections" />
              <Tab icon={<MatrixIcon fontSize="small" />} iconPosition="start" label="Subject–Teacher Matrix" />
              <Tab icon={<TimetableIcon fontSize="small" />} iconPosition="start" label="Weekly Timetable" />
              <Tab icon={<CsvIcon fontSize="small" />} iconPosition="start" label="CSV Student Import" />
              <Tab icon={<PeopleIcon fontSize="small" />} iconPosition="start" label={`Directories (${students.length}/${teachers.length})`} />
              <Tab icon={<AttendanceIcon fontSize="small" />} iconPosition="start" label="Grades & Fees" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <MuiAdminDashboard
              adminData={adminQuery.data || null}
              currentUser={currentUser}
              onOpenCreateSession={() => {
                setPreselectedTeacherId('');
                setCreateSessionOpen(true);
              }}
              onOpenCreateUser={() => setCreateUserOpen(true)}
              onRefresh={() => {
                void adminQuery.refetch();
              }}
              isLoading={adminQuery.isLoading}
            />
          )}

          {tab === 1 && <MuiClassSectionsSetup teachers={teachers} />}

          {tab === 2 && <MuiSubjectMatrixSetup teachers={teachers} />}

          {tab === 3 && <MuiWeeklyTimetableBuilder teachers={teachers} />}

          {tab === 4 && <MuiCsvImportWizard />}

          {tab === 5 && (
            <Box className="flex flex-col gap-5">
              <MuiStudentTable
                students={students}
                currentUser={currentUser}
                onStudentEnrolled={async () => {
                  await refreshDirectories();
                  notify('success', 'Student directory updated.');
                }}
              />
              <MuiTeacherTable
                teachers={teachers}
                currentUser={currentUser}
                onScheduleForTeacher={(teacherId) => {
                  setPreselectedTeacherId(teacherId);
                  setCreateSessionOpen(true);
                }}
                onTeacherCreated={async () => {
                  await refreshDirectories();
                  notify('success', 'Teacher directory updated.');
                }}
              />
            </Box>
          )}

          {tab === 6 && (
            <Box className="flex flex-col gap-5">
              <MuiAcademicsPanel currentUser={currentUser} teachers={teachers} students={students} />
              <MuiGradesFeesPanel currentUser={currentUser} students={students} />
            </Box>
          )}

          <MuiCreateSessionDialog
            open={createSessionOpen}
            onClose={() => setCreateSessionOpen(false)}
            teachers={teachers}
            defaultTeacherId={preselectedTeacherId}
            onSubmit={async (payload) => {
              await api.createSession(payload);
              notify('success', 'Session slot scheduled.');
              await refreshDirectories();
            }}
          />

          <MuiCreateUserDialog
            open={createUserOpen}
            onClose={() => setCreateUserOpen(false)}
            onSubmit={async (payload) => {
              const user = await api.createUser(payload);
              notify('success', `Student '${user.fullName}' created.`);
              await refreshDirectories();
              return user;
            }}
          />
        </Box>
      )}
    </RoleGuardShell>
  );
}
