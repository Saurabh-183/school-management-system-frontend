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
  Add as AddIcon,
  Chat as ChatIcon,
  Grade as GradeIcon,
  Send as SendIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { phase34Api } from '@/lib/phase34Api';
import { useAppContext } from '@/components/providers/AppProviders';

export function MuiTeacherCourseworkPanel() {
  const queryClient = useQueryClient();
  const { currentUser, notify } = useAppContext();

  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('2027-02-28T23:59:00.000Z');
  const [maxMarks, setMaxMarks] = useState(25);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});
  const [feedbackInputs, setFeedbackInputs] = useState<Record<string, string>>({});

  const [selectedConvId, setSelectedConvId] = useState('');
  const [replyText, setReplyText] = useState('');

  const sectionsQuery = useQuery({
    queryKey: ['class-sections', 'teacher-coursework'],
    queryFn: () => academicApi.listClassSections(),
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'teacher-coursework'],
    queryFn: () => academicApi.listSubjects(),
  });
  const assignmentsQuery = useQuery({
    queryKey: ['assignments', 'teacher'],
    queryFn: () => phase34Api.listAssignments(),
  });
  const conversationsQuery = useQuery({
    queryKey: ['conversations', 'teacher'],
    queryFn: () => phase34Api.listConversations(),
  });

  const sections = sectionsQuery.data || [];
  const subjects = subjectsQuery.data || [];
  const assignments = assignmentsQuery.data || [];
  const conversations = conversationsQuery.data || [];

  const activeSectionId = sectionId || sections[0]?._id || '';
  const activeSubjectId = subjectId || subjects[0]?._id || '';
  const activeAssignmentId = selectedAssignmentId || assignments[0]?._id || '';
  const activeConvId = selectedConvId || conversations[0]?._id || '';

  const submissionsQuery = useQuery({
    queryKey: ['assignment-submissions', activeAssignmentId],
    queryFn: () => phase34Api.listSubmissions(activeAssignmentId),
    enabled: Boolean(activeAssignmentId),
  });

  const messagesQuery = useQuery({
    queryKey: ['conversation-messages', activeConvId],
    queryFn: () => phase34Api.listMessages(activeConvId),
    enabled: Boolean(activeConvId),
  });

  const createAssignmentMutation = useMutation({
    mutationFn: () =>
      phase34Api.createAssignment({
        classSectionId: activeSectionId,
        subjectId: activeSubjectId,
        title: title.trim(),
        description: description.trim(),
        dueDate: new Date(dueDate).toISOString(),
        maxMarks,
      }),
    onSuccess: async () => {
      notify('success', 'Assignment published.');
      setTitle('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to create assignment'),
  });

  const gradeSubmissionMutation = useMutation({
    mutationFn: ({ submissionId, marksAwarded, feedback }: { submissionId: string; marksAwarded: number; feedback: string }) =>
      phase34Api.gradeSubmission(submissionId, { marksAwarded, feedback }),
    onSuccess: async () => {
      notify('success', 'Submission graded.');
      await queryClient.invalidateQueries({ queryKey: ['assignment-submissions', activeAssignmentId] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Grading failed'),
  });

  const sendMessageMutation = useMutation({
    mutationFn: () => phase34Api.sendMessage(activeConvId, replyText.trim()),
    onSuccess: async () => {
      setReplyText('');
      await queryClient.invalidateQueries({ queryKey: ['conversation-messages', activeConvId] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Reply failed'),
  });

  return (
    <Box className="flex flex-col gap-4">
      {/* Publish Assignment */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Publish Coursework Assignment
        </Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
          <TextField
            select
            size="small"
            label="Class Section"
            value={activeSectionId}
            onChange={(e) => setSectionId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ minWidth: 180 }}
          >
            {sections.map((sec) => (
              <option key={sec._id} value={sec._id}>
                {sec.grade} {sec.section}
              </option>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Subject"
            value={activeSubjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ minWidth: 180 }}
          >
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            type="number"
            label="Max Marks"
            value={maxMarks}
            onChange={(e) => setMaxMarks(Math.max(1, Number(e.target.value) || 1))}
            sx={{ width: 120 }}
          />
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' } }}>
          <TextField
            size="small"
            label="Instructions"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            label="Due Date (ISO)"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            sx={{ minWidth: 230 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            disabled={!activeSectionId || !activeSubjectId || !title.trim() || createAssignmentMutation.isPending}
            onClick={() => createAssignmentMutation.mutate()}
          >
            Publish
          </Button>
        </Stack>
      </Paper>

      {/* Grade Student Submissions */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Submissions & Grading
          </Typography>
          <TextField
            select
            size="small"
            label="Select Assignment"
            value={activeAssignmentId}
            onChange={(e) => setSelectedAssignmentId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ minWidth: 280 }}
          >
            {assignments.length === 0 ? (
              <option value="">No assignments yet</option>
            ) : (
              assignments.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.title} (Max {a.maxMarks})
                </option>
              ))
            )}
          </TextField>
        </Box>

        {submissionsQuery.isLoading ? (
          <CircularProgress size={24} />
        ) : (submissionsQuery.data || []).length === 0 ? (
          <Alert severity="info">No student submissions received yet for this assignment.</Alert>
        ) : (
          <Box className="flex flex-col gap-2">
            {(submissionsQuery.data || []).map((sub) => {
              const studentName = typeof sub.studentId === 'string' ? sub.studentId : sub.studentId.fullName;
              const marksVal = gradeInputs[sub._id] ?? (sub.marksAwarded !== null && sub.marksAwarded !== undefined ? String(sub.marksAwarded) : '');
              const feedbackVal = feedbackInputs[sub._id] ?? sub.feedback ?? '';
              return (
                <Paper key={sub._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={1.5}
                    sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {studentName}
                        </Typography>
                        <Chip size="small" label={sub.status} color={sub.isLate ? 'warning' : 'success'} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary" component="div">
                        File: {sub.fileName} • {sub.notes || 'No notes'}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <TextField
                        size="small"
                        type="number"
                        label="Marks"
                        value={marksVal}
                        onChange={(e) => setGradeInputs((prev) => ({ ...prev, [sub._id]: e.target.value }))}
                        sx={{ width: 95 }}
                      />
                      <TextField
                        size="small"
                        label="Feedback"
                        value={feedbackVal}
                        onChange={(e) => setFeedbackInputs((prev) => ({ ...prev, [sub._id]: e.target.value }))}
                        sx={{ width: 180 }}
                      />
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<GradeIcon />}
                        disabled={gradeSubmissionMutation.isPending}
                        onClick={() =>
                          gradeSubmissionMutation.mutate({
                            submissionId: sub._id,
                            marksAwarded: Number(marksVal) || 0,
                            feedback: feedbackVal,
                          })
                        }
                      >
                        Grade
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Box>
        )}
      </Paper>

      {/* Moderated Parent & Student Messages */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ChatIcon fontSize="small" color="primary" />
          Moderated Parent / Student Threads ({conversations.length})
        </Typography>

        {conversations.length === 0 ? (
          <Alert severity="info">No parent or student conversations initiated yet.</Alert>
        ) : (
          <Box className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Box className="flex flex-col gap-1">
              {conversations.map((conv) => {
                const studentName = typeof conv.studentId === 'string' ? conv.studentId : conv.studentId.fullName;
                const active = conv._id === activeConvId;
                return (
                  <Button
                    key={conv._id}
                    variant={active ? 'contained' : 'outlined'}
                    size="small"
                    onClick={() => setSelectedConvId(conv._id)}
                    sx={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  >
                    {studentName} — {conv.subjectLabel}
                  </Button>
                );
              })}
            </Box>

            <Box className="md:col-span-2 flex flex-col gap-2">
              <Paper variant="outlined" sx={{ p: 2, minHeight: 140, maxHeight: 240, overflowY: 'auto' }}>
                {(messagesQuery.data || []).map((msg) => (
                  <Box key={msg._id} sx={{ mb: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      {msg.senderName} ({msg.senderRole})
                    </Typography>
                    <Typography variant="body2">
                      {msg.body} {msg.senderId === currentUser?._id ? '(You)' : ''}
                    </Typography>
                  </Box>
                ))}
              </Paper>
              <Stack direction="row" spacing={1}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Write a reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <Button
                  variant="contained"
                  endIcon={<SendIcon />}
                  disabled={!activeConvId || !replyText.trim() || sendMessageMutation.isPending}
                  onClick={() => sendMessageMutation.mutate()}
                >
                  Reply
                </Button>
              </Stack>
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
