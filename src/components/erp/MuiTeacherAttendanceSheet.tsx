'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  CheckCircle as SaveIcon,
  DoneAll as AllPresentIcon,
  FactCheck as AttendanceIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { operationsApi } from '@/lib/operationsApi';
import { AttendanceStatus, User } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiTeacherAttendanceSheetProps {
  students: User[];
}

const STATUS_BUTTONS: Array<{ value: AttendanceStatus; short: string; label: string; color: 'success' | 'error' | 'warning' | 'info' }> = [
  { value: 'PRESENT', short: 'P', label: 'Present', color: 'success' },
  { value: 'ABSENT', short: 'A', label: 'Absent', color: 'error' },
  { value: 'LATE', short: 'L', label: 'Late', color: 'warning' },
  { value: 'EXCUSED', short: 'E', label: 'Excused', color: 'info' },
];

export function MuiTeacherAttendanceSheet({ students }: MuiTeacherAttendanceSheetProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [periodNo, setPeriodNo] = useState(0);
  const [subjectId, setSubjectId] = useState('');
  const [overrides, setOverrides] = useState<Record<string, AttendanceStatus>>({});

  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects-catalog'],
    queryFn: () => academicApi.listSubjects(),
  });
  const sections = sectionsQuery.data || [];
  const effectiveSectionId = selectedSectionId || sections[0]?._id || '';

  const enrollmentsQuery = useQuery({
    queryKey: ['enrollments', effectiveSectionId],
    queryFn: () => academicApi.listEnrollments(effectiveSectionId),
    enabled: Boolean(effectiveSectionId),
  });

  const roster = useMemo(() => {
    const enrolled = (enrollmentsQuery.data || []).map((en) => {
      const stu = typeof en.studentId === 'object' ? en.studentId : null;
      return {
        _id: stu?._id || (typeof en.studentId === 'string' ? en.studentId : ''),
        fullName: stu?.fullName || 'Student',
        email: stu?.email || '',
        rollNo: en.rollNo,
      };
    });
    if (enrolled.length > 0) return enrolled;
    return students.map((s, idx) => ({
      _id: s._id,
      fullName: s.fullName,
      email: s.email,
      rollNo: String(idx + 1).padStart(2, '0'),
    }));
  }, [enrollmentsQuery.data, students]);

  const statusMap = useMemo(() => {
    const next: Record<string, AttendanceStatus> = {};
    for (const stu of roster) {
      next[stu._id] = overrides[stu._id] || 'PRESENT';
    }
    return next;
  }, [overrides, roster]);

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const stu of roster) {
      const st = statusMap[stu._id] || 'PRESENT';
      if (st === 'PRESENT') present += 1;
      else if (st === 'ABSENT') absent += 1;
      else if (st === 'LATE') late += 1;
      else excused += 1;
    }
    return { present, absent, late, excused };
  }, [roster, statusMap]);

  const bulkMutation = useMutation({
    mutationFn: () =>
      operationsApi.markBulkAttendance({
        date,
        classSectionId: effectiveSectionId,
        periodNo,
        subjectId: subjectId || null,
        records: roster.map((stu) => ({
          studentId: stu._id,
          status: statusMap[stu._id] || 'PRESENT',
        })),
      }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['school-daily-attendance'] });
      const prevOverrides = { ...overrides };
      notify('info', `Submitting attendance for ${roster.length} student(s)...`);
      return { prevOverrides };
    },
    onError: (err: unknown, _vars, context) => {
      if (context?.prevOverrides) {
        setOverrides(context.prevOverrides);
      }
      notify('error', err instanceof Error ? err.message : 'Failed to save bulk attendance');
    },
    onSuccess: () => {
      notify('success', `Saved attendance for ${roster.length} students (${summary.present}P / ${summary.absent}A).`);
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['school-daily-attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['principal-overview'] }),
      ]);
    },
  });

  const handleRowKeyDown = (studentId: string, key: string) => {
    if (key === '1' || key.toLowerCase() === 'p') setOverrides((p) => ({ ...p, [studentId]: 'PRESENT' }));
    if (key === '2' || key.toLowerCase() === 'a') setOverrides((p) => ({ ...p, [studentId]: 'ABSENT' }));
    if (key === '3' || key.toLowerCase() === 'l') setOverrides((p) => ({ ...p, [studentId]: 'LATE' }));
    if (key === '4' || key.toLowerCase() === 'e') setOverrides((p) => ({ ...p, [studentId]: 'EXCUSED' }));
  };

  if (sectionsQuery.isLoading || subjectsQuery.isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AttendanceIcon color="primary" />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              1-Click Attendance Sheet
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Defaults all students to PRESENT. Tap status or press P / A / L / E when focused on a row.
            </Typography>
          </Box>
        </Box>
        <Button size="small" variant="outlined" startIcon={<AllPresentIcon />} onClick={() => setOverrides({})}>
          Mark All Present
        </Button>
      </Box>

      <Box className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-3">
        <TextField
          select
          label="Class Section"
          size="small"
          value={effectiveSectionId}
          onChange={(e) => {
            setSelectedSectionId(e.target.value);
            setOverrides({});
          }}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        >
          {sections.map((s) => (
            <option key={s._id} value={s._id}>
              {s.grade} - {s.section}
            </option>
          ))}
        </TextField>

        <TextField
          label="Date"
          type="date"
          size="small"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <TextField
          select
          label="Period"
          size="small"
          value={periodNo}
          onChange={(e) => setPeriodNo(Number(e.target.value))}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        >
          <option value={0}>Daily Homeroom (Period 0)</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
            <option key={p} value={p}>
              Period {p}
            </option>
          ))}
        </TextField>

        <TextField
          select
          label="Subject (Optional)"
          size="small"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        >
          <option value="">All / Homeroom</option>
          {(subjectsQuery.data || []).map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.code} · {sub.name}
            </option>
          ))}
        </TextField>
      </Box>

      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
        <Chip label={`Roster: ${roster.length}`} size="small" />
        <Chip label={`Present: ${summary.present}`} color="success" size="small" />
        <Chip label={`Absent: ${summary.absent}`} color="error" size="small" />
        <Chip label={`Late: ${summary.late}`} color="warning" size="small" />
        <Chip label={`Excused: ${summary.excused}`} color="info" size="small" />
      </Stack>

      {roster.length === 0 ? (
        <Alert severity="info">No students enrolled in this class section yet.</Alert>
      ) : (
        <Box className="flex flex-col gap-2">
          {roster.map((stu) => {
            const current = statusMap[stu._id] || 'PRESENT';
            return (
              <Box
                key={stu._id}
                tabIndex={0}
                onKeyDown={(e) => handleRowKeyDown(stu._id, e.key)}
                sx={{
                  p: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  flexWrap: 'wrap',
                  '&:focus': { outline: '2px solid', outlineColor: 'primary.main' },
                }}
              >
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    #{stu.rollNo} · {stu.fullName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stu.email}
                  </Typography>
                </Box>

                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={current}
                  onChange={(_e, nextVal: AttendanceStatus | null) => {
                    if (nextVal) setOverrides((prev) => ({ ...prev, [stu._id]: nextVal }));
                  }}
                >
                  {STATUS_BUTTONS.map((btn) => (
                    <ToggleButton
                      key={btn.value}
                      value={btn.value}
                      color={btn.color}
                      sx={{ px: { xs: 1.5, sm: 2 }, fontWeight: 700 }}
                    >
                      {btn.short}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              </Box>
            );
          })}
        </Box>
      )}

      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<SaveIcon />}
          disabled={!effectiveSectionId || roster.length === 0 || bulkMutation.isPending}
          onClick={() => bulkMutation.mutate()}
        >
          {bulkMutation.isPending ? 'Saving Roll Call...' : `Submit Attendance (${roster.length})`}
        </Button>
      </Box>
    </Paper>
  );
}
