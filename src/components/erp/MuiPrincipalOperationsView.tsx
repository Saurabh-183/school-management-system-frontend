'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Switch,
  FormControlLabel,
  Typography,
} from '@mui/material';
import {
  BarChart as ChartIcon,
  Check as ApproveIcon,
  Close as RejectIcon,
  EventBusy as LeaveIcon,
} from '@mui/icons-material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { operationsApi } from '@/lib/operationsApi';
import { LeaveRequestRecord } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

export function MuiPrincipalOperationsView() {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [statusFilter, setStatusFilter] = useState<'PENDING' | ''>('PENDING');
  const [markAbsentMap, setMarkAbsentMap] = useState<Record<string, boolean>>({});

  const dailyAttQuery = useQuery({
    queryKey: ['school-daily-attendance'],
    queryFn: () => operationsApi.getSchoolDailyAttendance(14),
  });

  const leavesQuery = useQuery({
    queryKey: ['leave-requests', statusFilter],
    queryFn: () => operationsApi.listLeaves(statusFilter || undefined),
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: { id: string; status: 'APPROVED' | 'REJECTED'; markAbsentOnApproval: boolean }) =>
      operationsApi.reviewLeave(vars.id, {
        status: vars.status,
        markAbsentOnApproval: vars.markAbsentOnApproval,
      }),
    onSuccess: async (updated) => {
      notify('success', `Leave request ${updated.status.toLowerCase()}.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['leave-requests'] }),
        queryClient.invalidateQueries({ queryKey: ['school-daily-attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['principal-overview'] }),
      ]);
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Failed to review leave request');
    },
  });

  const dailySeries = dailyAttQuery.data?.dailySeries || [];
  const leaves: LeaveRequestRecord[] = leavesQuery.data || [];

  return (
    <Box className="flex flex-col gap-5">
      {/* Live Attendance Breakdown Chart (Recharts) */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ChartIcon color="primary" />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Live Attendance Breakdown (Last 14 Days)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Daily school-wide Present, Late, Absent, and Excused distribution
              </Typography>
            </Box>
          </Box>
          <Button size="small" variant="outlined" onClick={() => dailyAttQuery.refetch()}>
            Refresh Chart
          </Button>
        </Box>

        {dailyAttQuery.isLoading ? (
          <Box sx={{ py: 5, textAlign: 'center' }}>
            <CircularProgress size={28} />
          </Box>
        ) : dailySeries.length === 0 ? (
          <Alert severity="info">
            No attendance records logged in the last 14 days yet. Mark attendance from the Teacher Sheet to populate this chart.
          </Alert>
        ) : (
          <Box sx={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="present" name="Present" stackId="att" fill="#16a34a" />
                <Bar dataKey="late" name="Late" stackId="att" fill="#f59e0b" />
                <Bar dataKey="absent" name="Absent" stackId="att" fill="#dc2626" />
                <Bar dataKey="excused" name="Excused" stackId="att" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Paper>

      {/* Principal Leave Approval Inbox */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LeaveIcon color="warning" />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Leave Approval Inbox
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Teacher leave requests route to Principal; Student leave requests can also be reviewed here.
              </Typography>
            </Box>
          </Box>

          <Stack direction="row" spacing={1}>
            <Chip
              label="Pending"
              clickable
              color={statusFilter === 'PENDING' ? 'primary' : 'default'}
              onClick={() => setStatusFilter('PENDING')}
            />
            <Chip
              label="All Requests"
              clickable
              color={statusFilter === '' ? 'primary' : 'default'}
              onClick={() => setStatusFilter('')}
            />
          </Stack>
        </Box>

        {leavesQuery.isLoading ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <CircularProgress size={26} />
          </Box>
        ) : leaves.length === 0 ? (
          <Alert severity="info">
            {statusFilter === 'PENDING' ? 'No pending leave requests in inbox.' : 'No leave requests submitted yet.'}
          </Alert>
        ) : (
          <Box className="flex flex-col gap-3">
            {leaves.map((lv) => {
              const applicant = typeof lv.applicantId === 'object' ? lv.applicantId : null;
              const sec = typeof lv.classSectionId === 'object' && lv.classSectionId ? lv.classSectionId : null;
              const markAbsent = markAbsentMap[lv._id] ?? lv.markAbsentOnApproval;

              return (
                <Paper key={lv._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {applicant?.fullName || 'Applicant'}
                        </Typography>
                        <Chip size="small" label={lv.applicantRole} />
                        {sec && <Chip size="small" variant="outlined" label={`${sec.grade}-${sec.section}`} />}
                        <Chip
                          size="small"
                          label={lv.status}
                          color={
                            lv.status === 'APPROVED'
                              ? 'success'
                              : lv.status === 'REJECTED'
                                ? 'error'
                                : 'warning'
                          }
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                        {new Date(lv.fromDate).toLocaleDateString()} – {new Date(lv.toDate).toLocaleDateString()} • Routed to {lv.approverRole}
                      </Typography>
                      <Typography variant="body2">{lv.reason}</Typography>
                    </Box>

                    {lv.status === 'PENDING' && (
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
                        {lv.applicantRole === 'STUDENT' && (
                          <FormControlLabel
                            control={
                              <Switch
                                size="small"
                                checked={markAbsent}
                                onChange={(e) =>
                                  setMarkAbsentMap((prev) => ({ ...prev, [lv._id]: e.target.checked }))
                                }
                              />
                            }
                            label={<Typography variant="caption">Mark Absent on Approval</Typography>}
                          />
                        )}
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<ApproveIcon />}
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: lv._id,
                                status: 'APPROVED',
                                markAbsentOnApproval: markAbsent,
                              })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<RejectIcon />}
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: lv._id,
                                status: 'REJECTED',
                                markAbsentOnApproval: false,
                              })
                            }
                          >
                            Reject
                          </Button>
                        </Stack>
                      </Box>
                    )}
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </Paper>
    </Box>
  );
}
