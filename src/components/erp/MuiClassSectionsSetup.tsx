'use client';

import React, { useState } from 'react';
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
  CheckCircle as ActiveIcon,
  DeleteOutlined as DeleteIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { Teacher } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiClassSectionsSetupProps {
  teachers: Teacher[];
}

export function MuiClassSectionsSetup({ teachers }: MuiClassSectionsSetupProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [yearLabel, setYearLabel] = useState('2027-2028');
  const [startDate, setStartDate] = useState('2027-04-01');
  const [endDate, setEndDate] = useState('2028-03-31');

  const [selectedYearId, setSelectedYearId] = useState('');
  const [grade, setGrade] = useState('Class 10');
  const [section, setSection] = useState('A');
  const [room, setRoom] = useState('Block-B 102');
  const [capacity, setCapacity] = useState(40);
  const [classTeacherId, setClassTeacherId] = useState('');

  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => academicApi.listAcademicYears(),
  });

  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });

  const effectiveYearId =
    selectedYearId ||
    yearsQuery.data?.find((y) => y.isActive)?._id ||
    yearsQuery.data?.[0]?._id ||
    '';

  const createYearMutation = useMutation({
    mutationFn: () =>
      academicApi.createAcademicYear({
        label: yearLabel.trim(),
        startDate,
        endDate,
        isActive: yearsQuery.data?.length === 0,
      }),
    onSuccess: async () => {
      notify('success', `Academic year '${yearLabel}' created.`);
      await queryClient.invalidateQueries({ queryKey: ['academic-years'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to create year'),
  });

  const activateYearMutation = useMutation({
    mutationFn: (id: string) => academicApi.activateAcademicYear(id),
    onSuccess: async () => {
      notify('success', 'Active academic year updated.');
      await queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      await queryClient.invalidateQueries({ queryKey: ['principal-overview'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to activate year'),
  });

  const createSectionMutation = useMutation({
    mutationFn: () =>
      academicApi.createClassSection({
        academicYearId: effectiveYearId,
        grade: grade.trim(),
        section: section.trim().toUpperCase(),
        room: room.trim(),
        capacity: Number(capacity) || 40,
        classTeacherId: classTeacherId || null,
      }),
    onSuccess: async () => {
      notify('success', `Class section ${grade}-${section.toUpperCase()} created.`);
      await queryClient.invalidateQueries({ queryKey: ['class-sections'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to create section'),
  });

  const deleteSectionMutation = useMutation({
    mutationFn: (id: string) => academicApi.deleteClassSection(id),
    onSuccess: async () => {
      notify('success', 'Class section removed.');
      await queryClient.invalidateQueries({ queryKey: ['class-sections'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to delete section'),
  });

  if (yearsQuery.isLoading || sectionsQuery.isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  const years = yearsQuery.data || [];
  const sections = sectionsQuery.data || [];

  return (
    <Box className="flex flex-col gap-5">
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Academic Years
        </Typography>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            createYearMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4"
        >
          <TextField label="Label (e.g. 2026-2027)" size="small" required value={yearLabel} onChange={(e) => setYearLabel(e.target.value)} />
          <TextField label="Start Date" type="date" size="small" required value={startDate} onChange={(e) => setStartDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="End Date" type="date" size="small" required value={endDate} onChange={(e) => setEndDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <Button type="submit" variant="contained" size="small" startIcon={<AddIcon />} disabled={createYearMutation.isPending}>
            Add Academic Year
          </Button>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Label</TableCell>
                <TableCell>Window</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {years.map((yr) => (
                <TableRow key={yr._id}>
                  <TableCell sx={{ fontWeight: 600 }}>{yr.label}</TableCell>
                  <TableCell>
                    {new Date(yr.startDate).toLocaleDateString()} – {new Date(yr.endDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Chip label={yr.isActive ? 'ACTIVE' : 'INACTIVE'} color={yr.isActive ? 'success' : 'default'} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    {!yr.isActive && (
                      <Button size="small" startIcon={<ActiveIcon />} onClick={() => activateYearMutation.mutate(yr._id)}>
                        Set Active
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Classes & Sections
        </Typography>

        {years.length === 0 ? (
          <Alert severity="info">Create at least one Academic Year above before adding Class Sections.</Alert>
        ) : (
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              createSectionMutation.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-6 gap-3 mb-4"
          >
            <TextField
              select
              label="Academic Year"
              size="small"
              value={effectiveYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              {years.map((y) => (
                <option key={y._id} value={y._id}>
                  {y.label} {y.isActive ? '(Active)' : ''}
                </option>
              ))}
            </TextField>
            <TextField label="Grade" size="small" required value={grade} onChange={(e) => setGrade(e.target.value)} />
            <TextField label="Section" size="small" required value={section} onChange={(e) => setSection(e.target.value)} />
            <TextField label="Room" size="small" value={room} onChange={(e) => setRoom(e.target.value)} />
            <TextField
              select
              label="Class Teacher"
              size="small"
              value={classTeacherId}
              onChange={(e) => setClassTeacherId(e.target.value)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName}
                </option>
              ))}
            </TextField>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                label="Cap"
                type="number"
                size="small"
                sx={{ width: 80 }}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
              <Button type="submit" variant="contained" size="small" disabled={createSectionMutation.isPending} sx={{ flex: 1 }}>
                Add
              </Button>
            </Box>
          </Box>
        )}

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Grade & Section</TableCell>
                <TableCell>Academic Year</TableCell>
                <TableCell>Class Teacher</TableCell>
                <TableCell>Room</TableCell>
                <TableCell align="right">Capacity</TableCell>
                <TableCell align="right">Delete</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sections.map((sec) => {
                const yearObj = typeof sec.academicYearId === 'object' ? sec.academicYearId : null;
                return (
                  <TableRow key={sec._id}>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {sec.grade} – {sec.section}
                    </TableCell>
                    <TableCell>{yearObj?.label || '—'}</TableCell>
                    <TableCell>{sec.classTeacherId?.fullName || 'Unassigned'}</TableCell>
                    <TableCell>{sec.room || '—'}</TableCell>
                    <TableCell align="right">{sec.capacity}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Delete Section">
                        <IconButton size="small" color="error" onClick={() => deleteSectionMutation.mutate(sec._id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
