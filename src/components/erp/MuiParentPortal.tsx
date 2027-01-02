'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Chat as ChatIcon,
  Download as PdfIcon,
  FamilyRestroom as ParentIcon,
  Payment as PayIcon,
  School as ReportIcon,
} from '@mui/icons-material';
import { erpApi } from '@/lib/erpApi';
import { phase34Api } from '@/lib/phase34Api';
import { api } from '@/lib/api';
import { User } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

interface MuiParentPortalProps {
  currentUser: User;
}

export function MuiParentPortal({ currentUser }: MuiParentPortalProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [selectedChildId, setSelectedChildId] = useState('ALL');
  const [tab, setTab] = useState(0);
  const [selectedConvId, setSelectedConvId] = useState('');
  const [newTeacherId, setNewTeacherId] = useState('');
  const [messageText, setMessageText] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['parent-overview', currentUser._id],
    queryFn: () => erpApi.getParentOverview(),
  });
  const reportCardsQuery = useQuery({
    queryKey: ['parent-report-cards', selectedChildId],
    queryFn: () =>
      phase34Api.listReportCards(selectedChildId === 'ALL' ? undefined : selectedChildId),
  });
  const conversationsQuery = useQuery({
    queryKey: ['conversations', currentUser._id],
    queryFn: () => phase34Api.listConversations(),
  });
  const teachersQuery = useQuery({
    queryKey: ['teachers', currentUser.schoolId],
    queryFn: () => api.getTeachers(),
  });

  const activeConvId = selectedConvId || conversationsQuery.data?.[0]?._id || '';
  const messagesQuery = useQuery({
    queryKey: ['messages', activeConvId],
    queryFn: () => phase34Api.listMessages(activeConvId),
    enabled: Boolean(activeConvId),
  });

  const payMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const order = await phase34Api.createRazorpayOrder(invoiceId);
      return order;
    },
    onSuccess: (order) => {
      notify(
        'success',
        `Razorpay Order ${order.orderId} ready (INR ${order.amount}). Complete checkout or webhook settlement.`
      );
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Payment order failed'),
  });

  const startChatMutation = useMutation({
    mutationFn: () => {
      const childId =
        selectedChildId !== 'ALL'
          ? selectedChildId
          : overviewQuery.data?.children[0]?._id || '';
      const teacherId = newTeacherId || teachersQuery.data?.[0]?._id || '';
      return phase34Api.startConversation({
        studentId: childId,
        teacherId,
        subjectLabel: 'Parent–Teacher Check-In',
        initialMessage: messageText.trim() || 'Hello, checking in on student progress.',
      });
    },
    onSuccess: async (conv) => {
      setMessageText('');
      setSelectedConvId(conv._id);
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      await queryClient.invalidateQueries({ queryKey: ['messages', conv._id] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Could not start conversation'),
  });

  const sendMessageMutation = useMutation({
    mutationFn: () => phase34Api.sendMessage(activeConvId, messageText.trim()),
    onSuccess: async () => {
      setMessageText('');
      await queryClient.invalidateQueries({ queryKey: ['messages', activeConvId] });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to send message'),
  });

  const data = overviewQuery.data;
  const children = data?.children || [];

  const filteredAttendance = useMemo(() => {
    const list = data?.attendance || [];
    return selectedChildId === 'ALL' ? list : list.filter((a) => a.studentId?._id === selectedChildId);
  }, [data?.attendance, selectedChildId]);

  const filteredInvoices = useMemo(() => {
    const list = data?.invoices || [];
    return selectedChildId === 'ALL' ? list : list.filter((i) => i.studentId?._id === selectedChildId);
  }, [data?.invoices, selectedChildId]);

  if (overviewQuery.isLoading) {
    return (
      <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={30} />
      </Paper>
    );
  }

  return (
    <Box className="flex flex-col gap-4">
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ParentIcon color="primary" />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Parent Portal — {currentUser.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {children.length} linked student(s) • Attendance {data?.metrics.attendanceRate ?? 0}% • Outstanding Fees INR {(data?.metrics.outstandingFees ?? 0).toLocaleString()}
              </Typography>
            </Box>
          </Box>

          {/* Sibling Switcher */}
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Chip
              label={`All Children (${children.length})`}
              clickable
              color={selectedChildId === 'ALL' ? 'primary' : 'default'}
              onClick={() => setSelectedChildId('ALL')}
            />
            {children.map((ch) => (
              <Chip
                key={ch._id}
                label={`${ch.fullName} (${ch.classGrade || 'Student'})`}
                clickable
                color={selectedChildId === ch._id ? 'primary' : 'default'}
                onClick={() => setSelectedChildId(ch._id)}
              />
            ))}
          </Stack>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab icon={<CalendarIcon fontSize="small" />} iconPosition="start" label="Attendance Calendar" />
          <Tab icon={<PayIcon fontSize="small" />} iconPosition="start" label="Fees & Receipts" />
          <Tab icon={<ReportIcon fontSize="small" />} iconPosition="start" label="Report Cards" />
          <Tab icon={<ChatIcon fontSize="small" />} iconPosition="start" label="Teacher Messaging" />
        </Tabs>
      </Paper>

      {tab === 0 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Daily Attendance Calendar Log ({filteredAttendance.length} records)
          </Typography>
          {filteredAttendance.length === 0 ? (
            <Alert severity="info">No attendance logs recorded yet.</Alert>
          ) : (
            <Box className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {filteredAttendance.map((att) => (
                <Card key={att._id} variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {new Date(att.date).toLocaleDateString()}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                      {att.studentId?.fullName}
                    </Typography>
                    <Chip
                      size="small"
                      label={att.status}
                      color={att.status === 'PRESENT' ? 'success' : att.status === 'ABSENT' ? 'error' : 'warning'}
                      sx={{ mt: 0.5, height: 20, fontSize: '0.68rem' }}
                    />
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {tab === 1 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Fee Invoices & Receipts
          </Typography>
          <Box className="flex flex-col gap-2">
            {filteredInvoices.map((inv) => (
              <Paper key={inv._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {inv.title} — {inv.studentId?.fullName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      INR {inv.amount.toLocaleString()} • Due {new Date(inv.dueDate).toLocaleDateString()} • Status: {inv.status}
                    </Typography>
                  </Box>
                  {inv.status === 'PAID' ? (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<PdfIcon />}
                      onClick={() => void phase34Api.downloadFeeReceiptPdf(inv._id)}
                    >
                      Download Receipt PDF
                    </Button>
                  ) : (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PayIcon />}
                      disabled={payMutation.isPending}
                      onClick={() => payMutation.mutate(inv._id)}
                    >
                      Initiate Razorpay Checkout
                    </Button>
                  )}
                </Box>
              </Paper>
            ))}
          </Box>
        </Paper>
      )}

      {tab === 2 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Published Report Cards
          </Typography>
          {(reportCardsQuery.data || []).length === 0 ? (
            <Alert severity="info">No report cards published by the Principal yet.</Alert>
          ) : (
            <Box className="flex flex-col gap-2">
              {(reportCardsQuery.data || []).map((card) => {
                const exam = typeof card.examId === 'object' ? card.examId : null;
                const stu = typeof card.studentId === 'object' ? card.studentId : null;
                return (
                  <Paper key={card._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {exam?.name || 'Exam'} — {stu?.fullName || 'Student'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {card.overallPercentage}% • Grade {card.overallGrade} • Class Rank #{card.classRank}
                        </Typography>
                      </Box>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PdfIcon />}
                        onClick={() => void phase34Api.downloadReportCardPdf(card._id)}
                      >
                        Download Report Card PDF
                      </Button>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </Paper>
      )}

      {tab === 3 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Moderated Teacher Messaging
          </Typography>
          <Box className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
            <TextField
              select
              label="Assigned Teacher"
              size="small"
              value={newTeacherId || teachersQuery.data?.[0]?._id || ''}
              onChange={(e) => setNewTeacherId(e.target.value)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              {(teachersQuery.data || []).map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.specialization})
                </option>
              ))}
            </TextField>
            <TextField
              label="Message"
              size="small"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Write a message to assigned faculty..."
            />
            <Button
              variant="contained"
              disabled={startChatMutation.isPending || sendMessageMutation.isPending}
              onClick={() => {
                if (activeConvId) {
                  sendMessageMutation.mutate();
                } else {
                  startChatMutation.mutate();
                }
              }}
            >
              {activeConvId ? 'Send Message' : 'Start Conversation'}
            </Button>
          </Box>

          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
            {(conversationsQuery.data || []).map((conv) => (
              <Chip
                key={conv._id}
                label={conv.subjectLabel}
                clickable
                color={activeConvId === conv._id ? 'primary' : 'default'}
                onClick={() => setSelectedConvId(conv._id)}
              />
            ))}
          </Stack>

          <Box className="flex flex-col gap-2">
            {(messagesQuery.data || []).map((m) => (
              <Paper key={m._id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                  {m.senderName} ({m.senderRole})
                </Typography>
                <Typography variant="body2">{m.body}</Typography>
              </Paper>
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
}
