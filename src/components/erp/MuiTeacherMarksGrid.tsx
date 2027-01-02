'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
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
  Grading as MarksIcon,
  Lock as LockIcon,
  Save as SaveIcon,
  Send as SubmitIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { phase34Api } from '@/lib/phase34Api';
import { User } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

function previewGrade(marks: number, maxMarks: number): { pct: string; grade: string } {
  if (!Number.isFinite(marks) || maxMarks <= 0) return { pct: '—', grade: '—' };
  const pctNum = Math.round((marks / maxMarks) * 1000) / 10;
  let grade = 'F';
  if (pctNum >= 90) grade = 'A+';
  else if (pctNum >= 80) grade = 'A';
  else if (pctNum >= 70) grade = 'B+';
  else if (pctNum >= 60) grade = 'B';
  else if (pctNum >= 50) grade = 'C';
  else if (pctNum >= 40) grade = 'D';
  return { pct: `${pctNum}%`, grade };
}

interface MuiTeacherMarksGridProps {
  students: User[];
}

export function MuiTeacherMarksGrid({ students }: MuiTeacherMarksGridProps) {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [marksEdits, setMarksEdits] = useState<Record<string, string>>({});
  const [remarksEdits, setRemarksEdits] = useState<Record<string, string>>({});
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const examsQuery = useQuery({
    queryKey: ['exams'],
    queryFn: () => phase34Api.listExams(),
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects-catalog'],
    queryFn: () => academicApi.listSubjects(),
  });

  const exams = examsQuery.data || [];
  const subjects = subjectsQuery.data || [];
  const effectiveExamId = selectedExamId || exams[0]?._id || '';
  const effectiveSubjectId = selectedSubjectId || subjects[0]?._id || '';

  const resultsQuery = useQuery({
    queryKey: ['exam-results', effectiveExamId],
    queryFn: () => phase34Api.listExamResults(effectiveExamId),
    enabled: Boolean(effectiveExamId),
  });

  const existingSubjectResults = useMemo(() => {
    return (resultsQuery.data || []).filter((r) => {
      const subId = typeof r.subjectId === 'object' ? r.subjectId._id : r.subjectId;
      return subId === effectiveSubjectId;
    });
  }, [effectiveSubjectId, resultsQuery.data]);

  const activeExam = exams.find((e) => e._id === effectiveExamId);
  const activeSectionId =
    activeExam && typeof activeExam.classSectionId === 'object'
      ? activeExam.classSectionId._id
      : typeof activeExam?.classSectionId === 'string'
        ? activeExam.classSectionId
        : '';

  const enrollmentsQuery = useQuery({
    queryKey: ['enrollments', activeSectionId],
    queryFn: () => academicApi.listEnrollments(activeSectionId),
    enabled: Boolean(activeSectionId),
  });

  const roster = useMemo(() => {
    const enrolled = (enrollmentsQuery.data || []).map((e) => {
      const stu = typeof e.studentId === 'object' ? e.studentId : null;
      return {
        _id: stu?._id || (typeof e.studentId === 'string' ? e.studentId : ''),
        fullName: stu?.fullName || 'Student',
        rollNo: e.rollNo,
      };
    });
    if (enrolled.length > 0) return enrolled;
    return students.map((s, idx) => ({
      _id: s._id,
      fullName: s.fullName,
      rollNo: String(idx + 1).padStart(2, '0'),
    }));
  }, [enrollmentsQuery.data, students]);

  const workflowStatus = existingSubjectResults[0]?.workflowStatus || 'DRAFT';
  const isLocked = workflowStatus === 'APPROVED' || workflowStatus === 'PUBLISHED';

  const saveDraftMutation = useMutation({
    mutationFn: () => {
      const records = roster.map((stu) => {
        const existing = existingSubjectResults.find((r) => {
          const sid = typeof r.studentId === 'object' ? r.studentId._id : r.studentId;
          return sid === stu._id;
        });
        const rawMarks = marksEdits[stu._id] ?? String(existing?.marksObtained ?? 0);
        const marksObtained = Math.min(maxMarks, Math.max(0, Number(rawMarks) || 0));
        const remarks = remarksEdits[stu._id] ?? existing?.remarks ?? '';
        return { studentId: stu._id, marksObtained, remarks };
      });
      return phase34Api.bulkSaveMarks(effectiveExamId, {
        subjectId: effectiveSubjectId,
        maxMarks,
        records,
      });
    },
    onSuccess: async () => {
      notify('success', 'Draft marks saved successfully.');
      await queryClient.invalidateQueries({ queryKey: ['exam-results', effectiveExamId] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to save marks'),
  });

  const submitMutation = useMutation({
    mutationFn: () => phase34Api.submitMarks(effectiveExamId, effectiveSubjectId),
    onSuccess: async (res) => {
      notify('success', `Submitted ${res.submittedCount} record(s) for Principal approval.`);
      await queryClient.invalidateQueries({ queryKey: ['exam-results'] });
    },
    onError: (err: unknown) => notify('error', err instanceof Error ? err.message : 'Failed to submit marks'),
  });

  const handleMarksKeyDown = (rowIndex: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      inputRefs.current[rowIndex + 1]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      inputRefs.current[rowIndex - 1]?.focus();
    }
  };

  if (examsQuery.isLoading || subjectsQuery.isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <MarksIcon color="primary" />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Keyboard-Navigable Marks Entry Grid
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Use ArrowUp / ArrowDown / Enter to move rapidly across student rows. Marks lock after Principal approval.
            </Typography>
          </Box>
        </Box>
        <Chip
          icon={isLocked ? <LockIcon fontSize="small" /> : undefined}
          label={`Workflow: ${workflowStatus}`}
          color={
            workflowStatus === 'PUBLISHED'
              ? 'success'
              : workflowStatus === 'APPROVED'
                ? 'info'
                : workflowStatus === 'SUBMITTED'
                  ? 'warning'
                  : 'default'
          }
        />
      </Box>

      {isLocked && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          These marks are <strong>{workflowStatus}</strong> by the Principal and are locked against teacher edits.
        </Alert>
      )}

      {exams.length === 0 ? (
        <Alert severity="info">No exams scheduled yet. Ask an Admin or Principal to create an Exam first.</Alert>
      ) : (
        <>
          <Box className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <TextField
              select
              label="Exam"
              size="small"
              value={effectiveExamId}
              onChange={(e) => {
                setSelectedExamId(e.target.value);
                setMarksEdits({});
              }}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              {exams.map((ex) => {
                const sec = typeof ex.classSectionId === 'object' ? ex.classSectionId : null;
                return (
                  <option key={ex._id} value={ex._id}>
                    {ex.name} ({sec ? `${sec.grade}-${sec.section}` : ex.term})
                  </option>
                );
              })}
            </TextField>

            <TextField
              select
              label="Subject"
              size="small"
              value={effectiveSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setMarksEdits({});
              }}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code} · {sub.name}
                </option>
              ))}
            </TextField>

            <TextField
              label="Max Marks"
              type="number"
              size="small"
              disabled={isLocked}
              value={maxMarks}
              onChange={(e) => setMaxMarks(Math.max(1, Number(e.target.value) || 100))}
            />
          </Box>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Roll</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell>Marks (/ {maxMarks})</TableCell>
                  <TableCell>Grade Preview</TableCell>
                  <TableCell>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {roster.map((stu, idx) => {
                  const existing = existingSubjectResults.find((r) => {
                    const sid = typeof r.studentId === 'object' ? r.studentId._id : r.studentId;
                    return sid === stu._id;
                  });
                  const val = marksEdits[stu._id] ?? String(existing?.marksObtained ?? '');
                  const numericVal = Number(val || 0);
                  const preview = previewGrade(numericVal, maxMarks);
                  const remVal = remarksEdits[stu._id] ?? existing?.remarks ?? '';

                  return (
                    <TableRow key={stu._id}>
                      <TableCell sx={{ fontWeight: 700 }}>{stu.rollNo}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{stu.fullName}</TableCell>
                      <TableCell sx={{ width: 140 }}>
                        <TextField
                          size="small"
                          type="number"
                          disabled={isLocked}
                          value={val}
                          placeholder="0"
                          inputRef={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          slotProps={{
                            htmlInput: {
                              min: 0,
                              max: maxMarks,
                              onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => handleMarksKeyDown(idx, e),
                            },
                          }}
                          onChange={(e) => setMarksEdits((p) => ({ ...p, [stu._id]: e.target.value }))}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={`${preview.pct} · ${preview.grade}`}
                          color={preview.grade === 'F' ? 'error' : 'primary'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          disabled={isLocked}
                          value={remVal}
                          placeholder="Optional feedback"
                          onChange={(e) => setRemarksEdits((p) => ({ ...p, [stu._id]: e.target.value }))}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack direction="row" spacing={1.5} sx={{ mt: 3, justifyContent: 'flex-end' }}>
            <Button
              variant="outlined"
              startIcon={<SaveIcon />}
              disabled={isLocked || roster.length === 0 || saveDraftMutation.isPending}
              onClick={() => saveDraftMutation.mutate()}
            >
              Save Draft Marks
            </Button>
            <Button
              variant="contained"
              startIcon={<SubmitIcon />}
              disabled={isLocked || existingSubjectResults.length === 0 || submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              Submit for Principal Sign-Off
            </Button>
          </Stack>
        </>
      )}
    </Paper>
  );
}
