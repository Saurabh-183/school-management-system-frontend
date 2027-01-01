'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  CalendarViewWeek as TimetableIcon,
  DeleteOutlined as DeleteIcon,
  WarningAmber as ConflictIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { operationsApi } from '@/lib/operationsApi';
import { DayOfWeek, Teacher } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

const DAYS: DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

interface MuiWeeklyTimetableBuilderProps {
  teachers: Teacher[];
}

export function MuiWeeklyTimetableBuilder({ teachers }: MuiWeeklyTimetableBuilderProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('MON');
  const [periodNo, setPeriodNo] = useState(1);
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [substituteTeacherId, setSubstituteTeacherId] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:45');
  const [room, setRoom] = useState('Block-A 201');
  const [serverConflictError, setServerConflictError] = useState<string | null>(null);

  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects-catalog'],
    queryFn: () => academicApi.listSubjects(),
  });
  const timetableQuery = useQuery({
    queryKey: ['timetable-slots'],
    queryFn: () => operationsApi.listTimetable(),
  });

  const sections = sectionsQuery.data || [];
  const subjects = subjectsQuery.data || [];
  const allSlots = useMemo(() => timetableQuery.data || [], [timetableQuery.data]);

  const effectiveSectionId = selectedSectionId || sections[0]?._id || '';
  const effectiveSubjectId = subjectId || subjects[0]?._id || '';
  const effectiveTeacherId = teacherId || teachers[0]?._id || '';

  const liveConflictWarning = useMemo(() => {
    if (!effectiveSectionId || !effectiveTeacherId) return null;
    const samePeriod = allSlots.filter(
      (s) => s.dayOfWeek === dayOfWeek && s.periodNo === periodNo
    );

    const warnings: string[] = [];
    for (const slot of samePeriod) {
      const secObj = typeof slot.classSectionId === 'object' ? slot.classSectionId : null;
      const secId = secObj?._id || (typeof slot.classSectionId === 'string' ? slot.classSectionId : '');
      const secLabel = secObj ? `${secObj.grade}-${secObj.section}` : secId;
      if (secId === effectiveSectionId) {
        warnings.push(`Class ${secLabel} already scheduled at ${dayOfWeek} P${periodNo}`);
      }
      const tchObj = typeof slot.teacherId === 'object' ? slot.teacherId : null;
      const tchId = tchObj?._id || (typeof slot.teacherId === 'string' ? slot.teacherId : '');
      if (tchId === effectiveTeacherId) {
        warnings.push(`Teacher ${tchObj?.fullName || 'selected'} is busy in ${secLabel}`);
      }
      if (room.trim() && slot.room && slot.room.toLowerCase() === room.trim().toLowerCase()) {
        warnings.push(`Room '${room.trim()}' is occupied by ${secLabel}`);
      }
    }
    return warnings.length > 0 ? warnings.join(' | ') : null;
  }, [allSlots, dayOfWeek, effectiveSectionId, effectiveTeacherId, periodNo, room]);

  const createSlotMutation = useMutation({
    mutationFn: () =>
      operationsApi.createTimetableSlot({
        classSectionId: effectiveSectionId,
        subjectId: effectiveSubjectId,
        teacherId: effectiveTeacherId,
        substituteTeacherId: substituteTeacherId || null,
        dayOfWeek,
        periodNo,
        startTime,
        endTime,
        room: room.trim(),
      }),
    onSuccess: async () => {
      setServerConflictError(null);
      notify('success', `Timetable slot ${dayOfWeek} Period ${periodNo} saved.`);
      await queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to create timetable slot';
      setServerConflictError(msg);
      notify('error', msg);
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: (id: string) => operationsApi.deleteTimetableSlot(id),
    onSuccess: async () => {
      notify('success', 'Timetable slot removed.');
      await queryClient.invalidateQueries({ queryKey: ['timetable-slots'] });
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Failed to delete slot');
    },
  });

  const sectionSlots = useMemo(() => {
    return allSlots.filter((slot) => {
      const secId =
        typeof slot.classSectionId === 'object' ? slot.classSectionId._id : slot.classSectionId;
      return secId === effectiveSectionId;
    });
  }, [allSlots, effectiveSectionId]);

  if (sectionsQuery.isLoading || subjectsQuery.isLoading || timetableQuery.isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Box className="flex flex-col gap-5">
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <TimetableIcon color="primary" />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Weekly Timetable Builder (Live Conflict Guard)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Server and client enforce zero double-booking across Class Sections, Teachers, Substitute Teachers, and Rooms.
            </Typography>
          </Box>
        </Box>

        {liveConflictWarning && (
          <Alert severity="warning" icon={<ConflictIcon />} sx={{ mb: 2 }}>
            Pre-flight conflict preview: {liveConflictWarning}
          </Alert>
        )}

        {serverConflictError && (
          <Alert severity="error" onClose={() => setServerConflictError(null)} sx={{ mb: 2 }}>
            {serverConflictError}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            createSlotMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3"
        >
          <TextField
            select
            label="Class Section"
            size="small"
            value={effectiveSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {sections.map((s) => (
              <option key={s._id} value={s._id}>
                {s.grade} - {s.section}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Day of Week"
            size="small"
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Period #"
            size="small"
            value={periodNo}
            onChange={(e) => setPeriodNo(Number(e.target.value))}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                Period {p}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Subject"
            size="small"
            value={effectiveSubjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Primary Teacher"
            size="small"
            value={effectiveTeacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.fullName}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Substitute Teacher (Optional)"
            size="small"
            value={substituteTeacherId}
            onChange={(e) => setSubstituteTeacherId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            <option value="">None</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.fullName}
              </option>
            ))}
          </TextField>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              label="Start"
              size="small"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="09:00"
            />
            <TextField
              label="End"
              size="small"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              placeholder="09:45"
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              label="Room"
              size="small"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              sx={{ flex: 1 }}
            />
            <Button
              type="submit"
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              disabled={!effectiveSectionId || !effectiveSubjectId || !effectiveTeacherId || createSlotMutation.isPending}
            >
              Add
            </Button>
          </Box>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Weekly Schedule Grid
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
                {DAYS.map((d) => (
                  <TableCell key={d} sx={{ fontWeight: 700 }}>
                    {d}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {PERIODS.map((p) => (
                <TableRow key={p}>
                  <TableCell sx={{ fontWeight: 700 }}>P{p}</TableCell>
                  {DAYS.map((d) => {
                    const slot = sectionSlots.find((s) => s.dayOfWeek === d && s.periodNo === p);
                    if (!slot) {
                      return (
                        <TableCell key={d} sx={{ color: 'text.disabled' }}>
                          —
                        </TableCell>
                      );
                    }
                    const sub = typeof slot.subjectId === 'object' ? slot.subjectId : null;
                    const tch = typeof slot.teacherId === 'object' ? slot.teacherId : null;
                    const subTch = typeof slot.substituteTeacherId === 'object' ? slot.substituteTeacherId : null;

                    return (
                      <TableCell key={d} sx={{ minWidth: 140 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 0.5 }}>
                          <Box>
                            <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                              {sub ? `${sub.code} · ${sub.name}` : 'Subject'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {tch?.fullName || 'Teacher'} {slot.room ? `• ${slot.room}` : ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {slot.startTime}–{slot.endTime}
                            </Typography>
                            {subTch && (
                              <Chip size="small" color="warning" label={`Sub: ${subTch.fullName}`} sx={{ mt: 0.5, height: 18, fontSize: '0.65rem' }} />
                            )}
                          </Box>
                          <Tooltip title="Remove slot">
                            <IconButton size="small" color="error" onClick={() => deleteSlotMutation.mutate(slot._id)}>
                              <DeleteIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
