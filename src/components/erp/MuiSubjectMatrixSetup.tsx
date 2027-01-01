'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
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
import { Add as AddIcon, DeleteOutlined as DeleteIcon } from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { Teacher } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiSubjectMatrixSetupProps {
  teachers: Teacher[];
}

export function MuiSubjectMatrixSetup({ teachers }: MuiSubjectMatrixSetupProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjDept, setSubjDept] = useState('Computer Science');

  const [allocSectionId, setAllocSectionId] = useState('');
  const [allocSubjectId, setAllocSubjectId] = useState('');
  const [allocTeacherId, setAllocTeacherId] = useState('');
  const [weeklyPeriods, setWeeklyPeriods] = useState(5);

  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects-catalog'],
    queryFn: () => academicApi.listSubjects(),
  });
  const allocationsQuery = useQuery({
    queryKey: ['subject-allocations'],
    queryFn: () => academicApi.listSubjectAllocations(),
  });

  const sections = sectionsQuery.data || [];
  const subjects = subjectsQuery.data || [];
  const allocations = allocationsQuery.data || [];

  const effectiveSectionId = allocSectionId || sections[0]?._id || '';
  const effectiveSubjectId = allocSubjectId || subjects[0]?._id || '';
  const effectiveTeacherId = allocTeacherId || teachers[0]?._id || '';

  const createSubjectMutation = useMutation({
    mutationFn: () =>
      academicApi.createSubject({
        name: subjName.trim(),
        code: subjCode.trim().toUpperCase(),
        department: subjDept.trim(),
      }),
    onSuccess: async () => {
      notify('success', `Subject ${subjCode.toUpperCase()} added.`);
      setSubjName('');
      setSubjCode('');
      await queryClient.invalidateQueries({ queryKey: ['subjects-catalog'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to create subject'),
  });

  const createAllocationMutation = useMutation({
    mutationFn: () =>
      academicApi.createSubjectAllocation({
        classSectionId: effectiveSectionId,
        subjectId: effectiveSubjectId,
        teacherId: effectiveTeacherId,
        weeklyPeriods: Number(weeklyPeriods) || 5,
      }),
    onSuccess: async () => {
      notify('success', 'Subject allocated to teacher and section.');
      await queryClient.invalidateQueries({ queryKey: ['subject-allocations'] });
      await queryClient.invalidateQueries({ queryKey: ['principal-overview'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to allocate subject'),
  });

  const deleteAllocationMutation = useMutation({
    mutationFn: (id: string) => academicApi.deleteSubjectAllocation(id),
    onSuccess: async () => {
      notify('success', 'Allocation removed.');
      await queryClient.invalidateQueries({ queryKey: ['subject-allocations'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to delete allocation'),
  });

  if (sectionsQuery.isLoading || subjectsQuery.isLoading || allocationsQuery.isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Box className="flex flex-col gap-5">
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Subject Catalog
        </Typography>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            createSubjectMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4"
        >
          <TextField label="Subject Name" size="small" required value={subjName} onChange={(e) => setSubjName(e.target.value)} />
          <TextField label="Code (e.g. PH201)" size="small" required value={subjCode} onChange={(e) => setSubjCode(e.target.value)} />
          <TextField label="Department" size="small" required value={subjDept} onChange={(e) => setSubjDept(e.target.value)} />
          <Button type="submit" variant="contained" size="small" startIcon={<AddIcon />} disabled={createSubjectMutation.isPending}>
            Add Subject
          </Button>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {subjects.map((sub) => (
            <Chip
              key={sub._id}
              label={`${sub.code} · ${sub.name} (${sub.department || 'General'})`}
              variant="outlined"
            />
          ))}
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Subject–Teacher Allocation Matrix
        </Typography>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            createAllocationMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 mb-4"
        >
          <TextField
            select
            label="Class Section"
            size="small"
            value={effectiveSectionId}
            onChange={(e) => setAllocSectionId(e.target.value)}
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
            label="Subject"
            size="small"
            value={effectiveSubjectId}
            onChange={(e) => setAllocSubjectId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.code} - {s.name}
              </option>
            ))}
          </TextField>

          <TextField
            select
            label="Faculty Teacher"
            size="small"
            value={effectiveTeacherId}
            onChange={(e) => setAllocTeacherId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.fullName}
              </option>
            ))}
          </TextField>

          <TextField
            label="Periods / Week"
            type="number"
            size="small"
            value={weeklyPeriods}
            onChange={(e) => setWeeklyPeriods(Number(e.target.value))}
          />

          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={!effectiveSectionId || !effectiveSubjectId || !effectiveTeacherId || createAllocationMutation.isPending}
          >
            Assign Teacher
          </Button>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Class Section</TableCell>
                <TableCell>Subject</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Assigned Teacher</TableCell>
                <TableCell align="right">Weekly Periods</TableCell>
                <TableCell align="right">Remove</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {allocations.map((a) => {
                const sec = typeof a.classSectionId === 'object' ? a.classSectionId : null;
                const sub = typeof a.subjectId === 'object' ? a.subjectId : null;
                const tch = typeof a.teacherId === 'object' ? a.teacherId : null;
                return (
                  <TableRow key={a._id}>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {sec ? `${sec.grade} - ${sec.section}` : '—'}
                    </TableCell>
                    <TableCell>
                      {sub ? `${sub.code} · ${sub.name}` : '—'}
                    </TableCell>
                    <TableCell>{sub?.department || 'General'}</TableCell>
                    <TableCell>{tch?.fullName || '—'}</TableCell>
                    <TableCell align="right">{a.weeklyPeriods}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Remove Allocation">
                        <IconButton size="small" color="error" onClick={() => deleteAllocationMutation.mutate(a._id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {allocations.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No subject allocations created yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
