'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  IconButton,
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
  Tooltip,
  Typography,
} from '@mui/material';
import {
  FamilyRestroom as ParentIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { User } from '@/lib/types';
import { erpApi } from '@/lib/erpApi';
import { ParentOverviewResponse } from '@/lib/erpTypes';

interface MuiParentDashboardProps {
  currentUser: User;
}

export function MuiParentDashboard({ currentUser }: MuiParentDashboardProps) {
  const [data, setData] = useState<ParentOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<string>('ALL');
  const [subTab, setSubTab] = useState<number>(0);

  const loadParentPortal = useCallback(async () => {
    try {
      setLoading(true);
      const res = await erpApi.getParentOverview();
      setData(res);
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load parent portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    erpApi
      .getParentOverview()
      .then((res) => {
        if (!active) return;
        setData(res);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load parent portal');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredAttendance = useMemo(() => {
    const list = data?.attendance || [];
    if (selectedChildId === 'ALL') return list;
    return list.filter((a) => a.studentId?._id === selectedChildId);
  }, [data?.attendance, selectedChildId]);

  const filteredGrades = useMemo(() => {
    const list = data?.grades || [];
    if (selectedChildId === 'ALL') return list;
    return list.filter((g) => g.studentId?._id === selectedChildId);
  }, [data?.grades, selectedChildId]);

  const filteredInvoices = useMemo(() => {
    const list = data?.invoices || [];
    if (selectedChildId === 'ALL') return list;
    return list.filter((inv) => inv.studentId?._id === selectedChildId);
  }, [data?.invoices, selectedChildId]);

  const filteredSessions = useMemo(() => {
    const list = data?.sessions || [];
    if (selectedChildId === 'ALL') return list;
    return list.filter((s) => {
      const uid = typeof s.userId === 'object' && s.userId !== null ? s.userId._id : s.userId;
      return uid === selectedChildId;
    });
  }, [data?.sessions, selectedChildId]);

  return (
    <Box className="flex flex-col gap-6">
      <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
            <Avatar sx={{ width: 44, height: 44, bgcolor: 'action.hover', color: 'text.primary', border: '1px solid', borderColor: 'divider' }}>
              <ParentIcon fontSize="small" />
            </Avatar>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{currentUser.fullName}</Typography>
                <Chip label="Parent" size="small" variant="outlined" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {currentUser.email} • {currentUser.organization || 'School Campus'}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Filter by Child</InputLabel>
              <Select
                label="Filter by Child"
                value={selectedChildId}
                onChange={(e) => setSelectedChildId(e.target.value)}
              >
                <MenuItem value="ALL">All Linked Students ({data?.children.length || 0})</MenuItem>
                {(data?.children || []).map((child) => (
                  <MenuItem key={child._id} value={child._id}>
                    {child.fullName} ({child.classGrade || 'Student'})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={loadParentPortal} sx={{ border: '1px solid', borderColor: 'divider' }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Paper>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>}

      {loading ? (
        <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress size={32} /></Box>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, gap: 2 }}>
            {[
              { label: 'Linked Children', val: data?.metrics.linkedStudents ?? 0 },
              { label: 'Upcoming Sessions', val: data?.metrics.upcomingSessions ?? 0 },
              { label: 'Attendance Rate', val: `${data?.metrics.attendanceRate ?? 0}%` },
              { label: 'Average Grade', val: `${data?.metrics.averageGradePercentage ?? 0}%` },
              { label: 'Outstanding Fees', val: `INR ${data?.metrics.outstandingFees ?? 0}` },
            ].map((item) => (
              <Card key={item.label} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{item.label}</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>{item.val}</Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2.5, overflow: 'hidden' }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
              <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} variant="scrollable" scrollButtons="auto">
                <Tab label={`Attendance (${filteredAttendance.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Grades (${filteredGrades.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Fees (${filteredInvoices.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Sessions (${filteredSessions.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`School Notices (${data?.announcements.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
              </Tabs>
            </Box>

            {subTab === 0 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Subject</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Remarks</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredAttendance.length === 0 ? (
                      <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>No attendance records yet.</TableCell></TableRow>
                    ) : filteredAttendance.map((rec) => (
                      <TableRow key={rec._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{rec.studentId?.fullName}</TableCell>
                        <TableCell>{new Date(rec.date).toISOString().split('T')[0]}</TableCell>
                        <TableCell>{rec.subjectId?.name || 'Daily Roll Call'}</TableCell>
                        <TableCell>
                          <Chip label={rec.status} size="small" variant="outlined" color={rec.status === 'PRESENT' ? 'success' : rec.status === 'ABSENT' ? 'error' : 'warning'} />
                        </TableCell>
                        <TableCell>{rec.remarks || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 1 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 600 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Subject</TableCell>
                      <TableCell>Assessment</TableCell>
                      <TableCell>Score</TableCell>
                      <TableCell>Grade</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredGrades.length === 0 ? (
                      <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>No grades published yet.</TableCell></TableRow>
                    ) : filteredGrades.map((g) => (
                      <TableRow key={g._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{g.studentId?.fullName}</TableCell>
                        <TableCell>{g.subjectId?.name} ({g.subjectId?.code})</TableCell>
                        <TableCell>{g.title}</TableCell>
                        <TableCell>{g.score} / {g.maxScore}</TableCell>
                        <TableCell><Chip label={g.letterGrade} size="small" variant="outlined" color="primary" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 2 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 600 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Invoice</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Due Date</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredInvoices.length === 0 ? (
                      <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>No fee invoices found.</TableCell></TableRow>
                    ) : filteredInvoices.map((inv) => (
                      <TableRow key={inv._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{inv.studentId?.fullName}</TableCell>
                        <TableCell>{inv.title}</TableCell>
                        <TableCell>INR {inv.amount}</TableCell>
                        <TableCell>{new Date(inv.dueDate).toISOString().split('T')[0]}</TableCell>
                        <TableCell>
                          <Chip label={inv.status} size="small" variant="outlined" color={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'error' : 'warning'} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 3 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Mentor</TableCell>
                      <TableCell>Start (UTC)</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredSessions.length === 0 ? (
                      <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>No booked sessions yet.</TableCell></TableRow>
                    ) : filteredSessions.map((s) => (
                      <TableRow key={s._id} hover>
                        <TableCell>{typeof s.userId === 'object' && s.userId ? s.userId.fullName : 'Student'}</TableCell>
                        <TableCell>{typeof s.teacherId === 'object' && s.teacherId ? s.teacherId.fullName : 'Mentor'}</TableCell>
                        <TableCell>{new Date(s.startTime).toUTCString()}</TableCell>
                        <TableCell><Chip label={s.status} size="small" variant="outlined" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 4 && (
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {(data?.announcements || []).map((a) => (
                  <Paper key={a._id} elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{a.title}</Typography>
                      <Chip label={a.priority} size="small" variant="outlined" />
                    </Box>
                    <Typography variant="body2" color="text.secondary">{a.content}</Typography>
                  </Paper>
                ))}
              </Box>
            )}
          </Paper>
        </>
      )}
    </Box>
  );
}
