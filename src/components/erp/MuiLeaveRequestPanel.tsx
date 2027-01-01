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
  TextField,
  Typography,
} from '@mui/material';
import {
  Check as ApproveIcon,
  Close as RejectIcon,
  Send as SubmitIcon,
} from '@mui/icons-material';
import { operationsApi } from '@/lib/operationsApi';
import { User } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiLeaveRequestPanelProps {
  currentUser: User;
}

export function MuiLeaveRequestPanel({ currentUser }: MuiLeaveRequestPanelProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [fromDate, setFromDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');

  const canSubmit = currentUser.role === 'STUDENT' || currentUser.role === 'TEACHER';
  const canReviewStudent = currentUser.role === 'TEACHER';

  const leavesQuery = useQuery({
    queryKey: ['leave-requests', 'mine-and-inbox'],
    queryFn: () => operationsApi.listLeaves(),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      operationsApi.submitLeave({
        fromDate,
        toDate,
        reason: reason.trim(),
        markAbsentOnApproval: true,
      }),
    onSuccess: async () => {
      setReason('');
      notify(
        'success',
        currentUser.role === 'STUDENT'
          ? 'Leave request submitted to your class teacher.'
          : 'Leave request submitted to the Principal.'
      );
      await queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Failed to submit leave request');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      operationsApi.reviewLeave(vars.id, {
        status: vars.status,
        markAbsentOnApproval: true,
      }),
    onSuccess: async (updated) => {
      notify('success', `Student leave ${updated.status.toLowerCase()}.`);
      await queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Failed to review leave');
    },
  });

  const leaves = leavesQuery.data || [];

  return (
    <Box className="flex flex-col gap-4">
      {canSubmit && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
            Apply for Leave
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            {currentUser.role === 'STUDENT'
              ? 'Routed automatically to your assigned Class Teacher.'
              : 'Routed automatically to your School Principal.'}
          </Typography>

          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              submitMutation.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <TextField
              label="From Date"
              type="date"
              size="small"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="To Date"
              type="date"
              size="small"
              required
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Reason"
              size="small"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Medical / family reason..."
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<SubmitIcon />}
              disabled={submitMutation.isPending || reason.trim().length < 3}
            >
              Submit Leave
            </Button>
          </Box>
        </Paper>
      )}

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          {canReviewStudent ? 'Student Leave Approvals & My Requests' : 'My Leave History'}
        </Typography>

        {leavesQuery.isLoading ? (
          <CircularProgress size={26} />
        ) : leaves.length === 0 ? (
          <Alert severity="info">No leave requests found.</Alert>
        ) : (
          <Box className="flex flex-col gap-2">
            {leaves.map((lv) => {
              const applicant = typeof lv.applicantId === 'object' ? lv.applicantId : null;
              const isIncomingStudentLeave =
                canReviewStudent && lv.applicantRole === 'STUDENT' && lv.status === 'PENDING';

              return (
                <Paper key={lv._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {applicant?.fullName || 'Applicant'}
                        </Typography>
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
                        <Typography variant="caption" color="text.secondary">
                          {new Date(lv.fromDate).toLocaleDateString()} – {new Date(lv.toDate).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {lv.reason}
                      </Typography>
                    </Box>

                    {isIncomingStudentLeave && (
                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          startIcon={<ApproveIcon />}
                          onClick={() => reviewMutation.mutate({ id: lv._id, status: 'APPROVED' })}
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<RejectIcon />}
                          onClick={() => reviewMutation.mutate({ id: lv._id, status: 'REJECTED' })}
                        >
                          Reject
                        </Button>
                      </Stack>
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
