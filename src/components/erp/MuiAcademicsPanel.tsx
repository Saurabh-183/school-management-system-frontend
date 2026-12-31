'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, CheckCircle as SaveIcon } from '@mui/icons-material';
import { Teacher, User } from '@/lib/types';
import { erpApi } from '@/lib/erpApi';
import { AttendanceResponse, AttendanceStatus, Classroom, Subject } from '@/lib/erpTypes';

interface MuiAcademicsPanelProps {
  currentUser: User;
  teachers: Teacher[];
  students: User[];
}

export function MuiAcademicsPanel({ currentUser, teachers, students }: MuiAcademicsPanelProps) {
  const [subTab, setSubTab] = useState<number>(0);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [attendance, setAttendance] = useState<AttendanceResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canManageStructure =
    currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';
  const canMarkAttendance = canManageStructure || currentUser.role === 'TEACHER';

  // Classroom modal
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [classSection, setClassSection] = useState('A');
  const [classTeacherId, setClassTeacherId] = useState('');

  // Subject modal
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjClassId, setSubjClassId] = useState('');
  const [subjTeacherId, setSubjTeacherId] = useState('');

  // Attendance marking state
  const [attDate, setAttDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attSubjectId, setAttSubjectId] = useState<string>('');
  const [attClassroomId, setAttClassroomId] = useState<string>('');
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [savingAtt, setSavingAtt] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [clsList, subjList, attRes] = await Promise.all([
        erpApi.listClassrooms(),
        erpApi.listSubjects(),
        erpApi.getAttendance(),
      ]);
      setClassrooms(clsList);
      setSubjects(subjList);
      setAttendance(attRes);
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load academic records');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([erpApi.listClassrooms(), erpApi.listSubjects(), erpApi.getAttendance()])
      .then(([clsList, subjList, attRes]) => {
        if (!active) return;
        setClassrooms(clsList);
        setSubjects(subjList);
        setAttendance(attRes);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load academic records');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.createClassroom({
        name: className.trim(),
        section: classSection.trim() || 'A',
        academicYear: '2026-2027',
        classTeacherId: classTeacherId || null,
      });
      setSuccessMsg(`Classroom '${className} - ${classSection}' created.`);
      setClassName('');
      setClassSection('A');
      setClassTeacherId('');
      setClassModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create classroom');
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.createSubject({
        name: subjName.trim(),
        code: subjCode.trim().toUpperCase(),
        classroomId: subjClassId || null,
        teacherId: subjTeacherId || null,
      });
      setSuccessMsg(`Subject '${subjName}' created.`);
      setSubjName('');
      setSubjCode('');
      setSubjClassId('');
      setSubjTeacherId('');
      setSubjectModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create subject');
    }
  };

  const handleSaveAttendance = async () => {
    if (students.length === 0) return;
    try {
      setSavingAtt(true);
      await erpApi.markAttendance({
        date: attDate,
        classroomId: attClassroomId || null,
        subjectId: attSubjectId || null,
        records: students.map((st) => ({
          studentId: st._id,
          status: statusMap[st._id] || 'PRESENT',
        })),
      });
      setSuccessMsg(`Attendance saved for ${students.length} students on ${attDate}.`);
      await loadData();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSavingAtt(false);
    }
  };

  return (
    <Box className="flex flex-col gap-5">
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Classrooms, Subjects & Attendance</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage school cohorts, subjects, and daily attendance records
          </Typography>
        </Box>
        {canManageStructure && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" color="inherit" size="small" startIcon={<AddIcon />} onClick={() => setClassModalOpen(true)} sx={{ borderColor: 'divider' }}>
              Add Classroom
            </Button>
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setSubjectModalOpen(true)}>
              Add Subject
            </Button>
          </Box>
        )}
      </Box>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>}
      {successMsg && <Alert severity="success" onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
        {[
          { label: 'Classrooms', val: classrooms.length },
          { label: 'Subjects', val: subjects.length },
          { label: 'Attendance Records', val: attendance?.summary.total ?? 0 },
          { label: 'Attendance Rate', val: `${attendance?.summary.rate ?? 0}%` },
        ].map((card) => (
          <Card key={card.label} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{card.label}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>{card.val}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2.5, overflow: 'hidden' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} variant="scrollable" scrollButtons="auto">
            <Tab label={`Attendance Log (${attendance?.records.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
            {canMarkAttendance && <Tab label="Mark Daily Attendance" sx={{ textTransform: 'none', fontWeight: 600 }} />}
            <Tab label={`Classrooms (${classrooms.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
            <Tab label={`Subjects (${subjects.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
          </Tabs>
        </Box>

        {loading ? (
          <Box sx={{ py: 5, textAlign: 'center' }}><CircularProgress size={30} /></Box>
        ) : (
          <>
            {subTab === 0 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 600 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Class</TableCell>
                      <TableCell>Subject</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(attendance?.records || []).length === 0 ? (
                      <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>No attendance records found.</TableCell></TableRow>
                    ) : (attendance?.records || []).map((rec) => (
                      <TableRow key={rec._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{rec.studentId?.fullName}</TableCell>
                        <TableCell>{rec.classroomId ? `${rec.classroomId.name} - ${rec.classroomId.section}` : rec.studentId?.classGrade || '-'}</TableCell>
                        <TableCell>{rec.subjectId?.name || 'Daily Roll Call'}</TableCell>
                        <TableCell>{new Date(rec.date).toISOString().split('T')[0]}</TableCell>
                        <TableCell>
                          <Chip label={rec.status} size="small" variant="outlined" color={rec.status === 'PRESENT' ? 'success' : rec.status === 'ABSENT' ? 'error' : 'warning'} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {canMarkAttendance && subTab === 1 && (
              <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
                  <TextField label="Date" type="date" size="small" value={attDate} onChange={(e) => setAttDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                  <FormControl size="small" sx={{ minWidth: 180 }}>
                    <InputLabel>Classroom</InputLabel>
                    <Select label="Classroom" value={attClassroomId} onChange={(e) => setAttClassroomId(e.target.value)}>
                      <MenuItem value="">All / General</MenuItem>
                      {classrooms.map((c) => <MenuItem key={c._id} value={c._id}>{c.name} - {c.section}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Subject</InputLabel>
                    <Select label="Subject" value={attSubjectId} onChange={(e) => setAttSubjectId(e.target.value)}>
                      <MenuItem value="">Daily Roll Call</MenuItem>
                      {subjects.map((s) => <MenuItem key={s._id} value={s._id}>{s.name} ({s.code})</MenuItem>)}
                    </Select>
                  </FormControl>
                  <Button variant="contained" size="small" startIcon={<SaveIcon />} disabled={savingAtt || students.length === 0} onClick={handleSaveAttendance}>
                    {savingAtt ? 'Saving...' : 'Save Attendance'}
                  </Button>
                </Box>

                <TableContainer sx={{ overflowX: 'auto' }}>
                  <Table size="small" sx={{ minWidth: 500 }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Student</TableCell>
                        <TableCell>Class</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {students.map((st) => (
                        <TableRow key={st._id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{st.fullName}</TableCell>
                          <TableCell>{st.classGrade || '-'}</TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              value={statusMap[st._id] || 'PRESENT'}
                              onChange={(e) => setStatusMap((prev) => ({ ...prev, [st._id]: e.target.value as AttendanceStatus }))}
                              sx={{ minWidth: 140 }}
                            >
                              <MenuItem value="PRESENT">PRESENT</MenuItem>
                              <MenuItem value="ABSENT">ABSENT</MenuItem>
                              <MenuItem value="LATE">LATE</MenuItem>
                              <MenuItem value="EXCUSED">EXCUSED</MenuItem>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {subTab === (canMarkAttendance ? 2 : 1) && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 540 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Class</TableCell>
                      <TableCell>Academic Year</TableCell>
                      <TableCell>Class Teacher</TableCell>
                      <TableCell>Capacity</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {classrooms.map((c) => (
                      <TableRow key={c._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{c.name} - {c.section}</TableCell>
                        <TableCell>{c.academicYear}</TableCell>
                        <TableCell>{c.classTeacherId?.fullName || 'Unassigned'}</TableCell>
                        <TableCell>{c.capacity}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === (canMarkAttendance ? 3 : 2) && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Code</TableCell>
                      <TableCell>Subject</TableCell>
                      <TableCell>Classroom</TableCell>
                      <TableCell>Assigned Teacher</TableCell>
                      <TableCell>Credits</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {subjects.map((s) => (
                      <TableRow key={s._id} hover>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{s.code}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{s.name}</TableCell>
                        <TableCell>{s.classroomId ? `${s.classroomId.name} - ${s.classroomId.section}` : 'All Classes'}</TableCell>
                        <TableCell>{s.teacherId?.fullName || 'Unassigned'}</TableCell>
                        <TableCell>{s.credits}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}
      </Paper>

      <Dialog open={classModalOpen} onClose={() => setClassModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateClassroom}>
          <DialogTitle sx={{ fontWeight: 700 }}>Add Classroom</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Class Name" placeholder="e.g. Class 12" size="small" required value={className} onChange={(e) => setClassName(e.target.value)} />
            <TextField label="Section" placeholder="A" size="small" required value={classSection} onChange={(e) => setClassSection(e.target.value)} />
            <TextField select slotProps={{ select: { native: true } }} label="Class Teacher" size="small" value={classTeacherId} onChange={(e) => setClassTeacherId(e.target.value)}>
              <option value="">-- Optional --</option>
              {teachers.map((t) => <option key={t._id} value={t._id}>{t.fullName}</option>)}
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setClassModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained">Create</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={subjectModalOpen} onClose={() => setSubjectModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateSubject}>
          <DialogTitle sx={{ fontWeight: 700 }}>Add Subject</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Subject Name" placeholder="e.g. Computer Networks" size="small" required value={subjName} onChange={(e) => setSubjName(e.target.value)} />
            <TextField label="Subject Code" placeholder="CS405" size="small" required value={subjCode} onChange={(e) => setSubjCode(e.target.value)} />
            <TextField select slotProps={{ select: { native: true } }} label="Classroom" size="small" value={subjClassId} onChange={(e) => setSubjClassId(e.target.value)}>
              <option value="">-- All Classes --</option>
              {classrooms.map((c) => <option key={c._id} value={c._id}>{c.name} - {c.section}</option>)}
            </TextField>
            <TextField select slotProps={{ select: { native: true } }} label="Teacher" size="small" value={subjTeacherId} onChange={(e) => setSubjTeacherId(e.target.value)}>
              <option value="">-- Optional --</option>
              {teachers.map((t) => <option key={t._id} value={t._id}>{t.fullName}</option>)}
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setSubjectModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained">Create</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
