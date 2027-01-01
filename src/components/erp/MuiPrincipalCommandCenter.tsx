'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  AccountBalance as PrincipalIcon,
  CalendarMonth as YearIcon,
  Campaign as NoticeIcon,
  PendingActions as PendingIcon,
  Refresh as RefreshIcon,
  Settings as SetupIcon,
} from '@mui/icons-material';
import { erpApi } from '@/lib/erpApi';
import { AnnouncementPriority, User } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiPrincipalCommandCenterProps {
  currentUser: User;
}

export function MuiPrincipalCommandCenter({ currentUser }: MuiPrincipalCommandCenterProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePriority, setNoticePriority] = useState<AnnouncementPriority>('NORMAL');

  const overviewQuery = useQuery({
    queryKey: ['principal-overview', currentUser.schoolId],
    queryFn: () => erpApi.getPrincipalOverview(),
  });

  const createNoticeMutation = useMutation({
    mutationFn: () =>
      erpApi.createAnnouncement({
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        priority: noticePriority,
      }),
    onSuccess: async () => {
      notify('success', 'School announcement published.');
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['principal-overview'] });
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Failed to publish notice');
    },
  });

  if (overviewQuery.isLoading) {
    return (
      <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading Principal Command Center...
        </Typography>
      </Paper>
    );
  }

  if (overviewQuery.isError) {
    return (
      <Alert severity="error">
        {overviewQuery.error instanceof Error
          ? overviewQuery.error.message
          : 'Failed to load principal overview'}
      </Alert>
    );
  }

  const data = overviewQuery.data;
  const metrics = data?.metrics;
  const facultyLoad = data?.facultyLoad || [];
  const approvals = data?.pendingApprovals;
  const activeYear = data?.activeAcademicYear;

  const kpis = [
    { label: 'Students', value: metrics?.totalStudents ?? 0 },
    { label: 'Faculty', value: metrics?.totalTeachers ?? 0 },
    { label: 'Class Sections', value: metrics?.totalClassSections ?? metrics?.totalClassrooms ?? 0 },
    { label: 'Subjects', value: metrics?.totalSubjects ?? 0 },
    { label: 'Enrollments', value: metrics?.totalEnrollments ?? 0 },
    { label: 'Attendance Rate', value: `${metrics?.attendanceRate ?? 0}%` },
    { label: 'Fee Collection', value: `${metrics?.feeCollectionRate ?? 0}%` },
    { label: 'Outstanding Fees', value: `INR ${(metrics?.outstandingFees ?? 0).toLocaleString()}` },
  ];

  return (
    <Box className="flex flex-col gap-5">
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 46, height: 46, borderRadius: 2.5, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PrincipalIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {data?.school?.name || currentUser.organization || 'School'} — Command Center
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Principal: {currentUser.fullName} • {data?.school?.board || 'CBSE'} • {data?.school?.timezone || 'Asia/Kolkata'}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Tooltip title="Refresh Overview">
              <IconButton onClick={() => overviewQuery.refetch()} size="small">
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Button
              component={Link}
              href="/admin"
              variant="outlined"
              size="small"
              startIcon={<SetupIcon />}
            >
              Academic Setup
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<NoticeIcon />}
              onClick={() => setNoticeOpen(true)}
            >
              Publish Notice
            </Button>
          </Box>
        </Box>
      </Paper>

      <Box className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((item) => (
          <Card key={item.label} variant="outlined" sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ py: 2, px: 2.5 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {item.label}
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, mt: 0.5 }}>
                {item.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Box className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <YearIcon color="primary" fontSize="small" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Active Academic Year
              </Typography>
            </Box>
            <Chip
              label={activeYear ? 'ACTIVE' : 'NOT SET'}
              color={activeYear ? 'success' : 'warning'}
              size="small"
            />
          </Box>
          {activeYear ? (
            <Typography variant="body2" color="text.secondary">
              Session <strong>{activeYear.label}</strong> ({new Date(activeYear.startDate).toLocaleDateString()} –{' '}
              {new Date(activeYear.endDate).toLocaleDateString()})
            </Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No active academic year configured. Open Academic Setup to create and activate one.
            </Typography>
          )}
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PendingIcon color="warning" fontSize="small" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Pending Approvals Queue
              </Typography>
            </Box>
            <Chip label={`${approvals?.totalPending ?? 0} Pending`} size="small" variant="outlined" />
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip size="small" label={`Overdue Fees: ${approvals?.overdueInvoicesCount ?? 0}`} />
            <Chip size="small" label={`Transfers: ${approvals?.enrollmentTransfers ?? 0}`} />
            <Chip size="small" label={`Fee Waivers: ${approvals?.feeWaivers ?? 0}`} />
            <Chip size="small" label={`Leave Requests: ${approvals?.leaveRequests ?? 0}`} />
          </Box>
        </Paper>
      </Box>

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Faculty Teaching Load & Section Responsibility
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Faculty Name</TableCell>
                <TableCell>Specialization</TableCell>
                <TableCell align="right">Class Teacher Sections</TableCell>
                <TableCell align="right">Subject Allocations</TableCell>
                <TableCell align="right">Weekly Periods</TableCell>
                <TableCell align="right">Mentorship Sessions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {facultyLoad.map((row) => (
                <TableRow key={row.teacherId}>
                  <TableCell sx={{ fontWeight: 600 }}>
                    {row.fullName}
                    <Typography variant="caption" component="div" color="text.secondary">
                      {row.email}
                    </Typography>
                  </TableCell>
                  <TableCell>{row.specialization}</TableCell>
                  <TableCell align="right">{row.classTeacherSectionsCount}</TableCell>
                  <TableCell align="right">{row.subjectAllocationsCount}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={`${row.weeklyPeriodsTotal} / wk`} color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell align="right">{row.scheduledSessionsCount}</TableCell>
                </TableRow>
              ))}
              {facultyLoad.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No faculty members registered yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={noticeOpen} onClose={() => setNoticeOpen(false)} fullWidth maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createNoticeMutation.mutate();
          }}
        >
          <DialogTitle>Publish School Announcement</DialogTitle>
          <DialogContent className="flex flex-col gap-3 pt-3">
            <TextField
              label="Title"
              required
              fullWidth
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
            />
            <TextField
              select
              label="Priority"
              value={noticePriority}
              onChange={(e) => setNoticePriority(e.target.value as AnnouncementPriority)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </TextField>
            <TextField
              label="Message"
              required
              multiline
              rows={4}
              fullWidth
              value={noticeContent}
              onChange={(e) => setNoticeContent(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setNoticeOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={createNoticeMutation.isPending}>
              {createNoticeMutation.isPending ? 'Publishing...' : 'Publish'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
