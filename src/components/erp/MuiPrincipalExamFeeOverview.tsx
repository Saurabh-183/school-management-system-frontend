'use client';

import React, { useState } from 'react';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  CheckCircle as ApproveIcon,
  Download as PdfIcon,
  Payments as FeeIcon,
  Publish as PublishIcon,
  Undo as ReturnIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { phase34Api } from '@/lib/phase34Api';
import { useAppContext } from '@/components/providers/AppProviders';

export function MuiPrincipalExamFeeOverview() {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [examName, setExamName] = useState('Midterm Examination');
  const [examTerm, setExamTerm] = useState('Term 1');
  const [examDate, setExamDate] = useState('2027-02-20');
  const [sectionId, setSectionId] = useState('');
  const [principalRemarks, setPrincipalRemarks] = useState('Approved and verified by Principal Office.');

  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });
  const examsQuery = useQuery({
    queryKey: ['exams'],
    queryFn: () => phase34Api.listExams(),
  });
  const resultsQuery = useQuery({
    queryKey: ['exam-results', 'all'],
    queryFn: () => phase34Api.listExamResults(),
  });
  const reportCardsQuery = useQuery({
    queryKey: ['report-cards', 'all'],
    queryFn: () => phase34Api.listReportCards(),
  });
  const feeOverviewQuery = useQuery({
    queryKey: ['fee-collection-overview'],
    queryFn: () => phase34Api.getFeeCollectionOverview(),
  });

  const sections = sectionsQuery.data || [];
  const effectiveSectionId = sectionId || sections[0]?._id || '';

  const createExamMutation = useMutation({
    mutationFn: () =>
      phase34Api.createExam({
        classSectionId: effectiveSectionId,
        name: examName.trim(),
        term: examTerm.trim(),
        examDate,
      }),
    onSuccess: async () => {
      notify('success', `Exam '${examName}' created.`);
      await queryClient.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to create exam'),
  });

  const workflowMutation = useMutation({
    mutationFn: (vars: { examId: string; action: 'APPROVE' | 'PUBLISH' | 'RETURN_DRAFT' }) =>
      phase34Api.reviewExamWorkflow(vars.examId, {
        action: vars.action,
        principalRemarks: principalRemarks.trim(),
      }),
    onSuccess: async (res) => {
      notify('success', `Exam workflow '${res.action}' completed (${res.updatedCount} rows).`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['exam-results'] }),
        queryClient.invalidateQueries({ queryKey: ['report-cards'] }),
      ]);
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Workflow update failed'),
  });

  const exams = examsQuery.data || [];
  const allResults = resultsQuery.data || [];
  const feeSummary = feeOverviewQuery.data?.summary;

  return (
    <Box className="flex flex-col gap-5">
      {/* Fee Collection Overview */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <FeeIcon color="success" />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            School Fee Collection Overview
          </Typography>
        </Box>

        {feeOverviewQuery.isLoading ? (
          <CircularProgress size={26} />
        ) : (
          <Box className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Billed</Typography>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>INR {(feeSummary?.totalBilled ?? 0).toLocaleString()}</Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">Collected</Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>INR {(feeSummary?.totalCollected ?? 0).toLocaleString()}</Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">Outstanding</Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'warning.main' }}>INR {(feeSummary?.totalOutstanding ?? 0).toLocaleString()}</Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary">Collection Rate</Typography>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{feeSummary?.collectionRate ?? 100}%</Typography>
              </CardContent>
            </Card>
          </Box>
        )}
      </Paper>

      {/* Principal Exam Result Sign-Off Queue */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Schedule Exam & Result Sign-Off Queue
        </Typography>

        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            createExamMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4"
        >
          <TextField
            select
            label="Class Section"
            size="small"
            value={effectiveSectionId}
            onChange={(e) => setSectionId(e.target.value)}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            {sections.map((s) => (
              <option key={s._id} value={s._id}>
                {s.grade} - {s.section}
              </option>
            ))}
          </TextField>
          <TextField label="Exam Name" size="small" required value={examName} onChange={(e) => setExamName(e.target.value)} />
          <TextField label="Term" size="small" required value={examTerm} onChange={(e) => setExamTerm(e.target.value)} />
          <TextField label="Exam Date" type="date" size="small" required value={examDate} onChange={(e) => setExamDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <Button type="submit" variant="contained" size="small" startIcon={<AddIcon />} disabled={!effectiveSectionId || createExamMutation.isPending}>
            Create Exam
          </Button>
        </Box>

        <TextField
          label="Principal Sign-Off Remarks"
          size="small"
          fullWidth
          value={principalRemarks}
          onChange={(e) => setPrincipalRemarks(e.target.value)}
          sx={{ mb: 2 }}
        />

        {exams.length === 0 ? (
          <Alert severity="info">No exams created yet.</Alert>
        ) : (
          <Box className="flex flex-col gap-2">
            {exams.map((ex) => {
              const exResults = allResults.filter((r) => {
                const eid = typeof r.examId === 'object' ? r.examId._id : r.examId;
                return eid === ex._id;
              });
              const submittedCount = exResults.filter((r) => r.workflowStatus === 'SUBMITTED').length;
              const approvedCount = exResults.filter((r) => r.workflowStatus === 'APPROVED').length;
              const publishedCount = exResults.filter((r) => r.workflowStatus === 'PUBLISHED').length;
              const sec = typeof ex.classSectionId === 'object' ? ex.classSectionId : null;

              return (
                <Paper key={ex._id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {ex.name} · {sec ? `${sec.grade}-${sec.section}` : ex.term}
                      </Typography>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                        <Chip size="small" label={`Submitted: ${submittedCount}`} color={submittedCount > 0 ? 'warning' : 'default'} />
                        <Chip size="small" label={`Approved: ${approvedCount}`} color={approvedCount > 0 ? 'info' : 'default'} />
                        <Chip size="small" label={`Published: ${publishedCount}`} color={publishedCount > 0 ? 'success' : 'default'} />
                      </Stack>
                    </Box>

                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<ReturnIcon />}
                        disabled={submittedCount === 0 || workflowMutation.isPending}
                        onClick={() => workflowMutation.mutate({ examId: ex._id, action: 'RETURN_DRAFT' })}
                      >
                        Return Draft
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        color="info"
                        startIcon={<ApproveIcon />}
                        disabled={submittedCount === 0 || workflowMutation.isPending}
                        onClick={() => workflowMutation.mutate({ examId: ex._id, action: 'APPROVE' })}
                      >
                        Approve & Lock
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<PublishIcon />}
                        disabled={approvedCount === 0 || workflowMutation.isPending}
                        onClick={() => workflowMutation.mutate({ examId: ex._id, action: 'PUBLISH' })}
                      >
                        Publish Report Cards
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </Paper>

      {(reportCardsQuery.data || []).length > 0 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
            Generated Report Cards ({reportCardsQuery.data?.length})
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Rank</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell>Overall Score</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">PDF</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(reportCardsQuery.data || []).map((card) => {
                  const stu = typeof card.studentId === 'object' ? card.studentId : null;
                  return (
                    <TableRow key={card._id}>
                      <TableCell sx={{ fontWeight: 700 }}>#{card.classRank}</TableCell>
                      <TableCell>{stu?.fullName || 'Student'}</TableCell>
                      <TableCell>
                        {card.overallPercentage}% ({card.overallGrade})
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={card.workflowStatus} color={card.workflowStatus === 'PUBLISHED' ? 'success' : 'info'} />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          startIcon={<PdfIcon />}
                          onClick={() => void phase34Api.downloadReportCardPdf(card._id)}
                        >
                          Download PDF
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
