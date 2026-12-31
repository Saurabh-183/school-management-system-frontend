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
  Paper,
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
import { Add as AddIcon, Check as CheckIcon } from '@mui/icons-material';
import { User } from '@/lib/types';
import { erpApi } from '@/lib/erpApi';
import {
  AnnouncementPriority,
  AnnouncementRecord,
  AssessmentType,
  FeeCategory,
  FeeInvoicesResponse,
  GradesResponse,
  Subject,
} from '@/lib/erpTypes';

interface MuiGradesFeesPanelProps {
  currentUser: User;
  students: User[];
}

export function MuiGradesFeesPanel({ currentUser, students }: MuiGradesFeesPanelProps) {
  const [subTab, setSubTab] = useState<number>(0);
  const [gradesData, setGradesData] = useState<GradesResponse | null>(null);
  const [feesData, setFeesData] = useState<FeeInvoicesResponse | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canGrade =
    currentUser.role === 'SUPER_ADMIN' ||
    currentUser.role === 'PRINCIPAL' ||
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'TEACHER';
  const canManageFees =
    currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';

  // Dialog states
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);

  // Grade form
  const [gStudentId, setGStudentId] = useState('');
  const [gSubjectId, setGSubjectId] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gType, setGType] = useState<AssessmentType>('EXAM');
  const [gScore, setGScore] = useState('85');
  const [gMaxScore, setGMaxScore] = useState('100');

  // Fee form
  const [fStudentId, setFStudentId] = useState('');
  const [fTitle, setFTitle] = useState('');
  const [fCategory, setFCategory] = useState<FeeCategory>('TUITION');
  const [fAmount, setFAmount] = useState('15000');
  const [fDueDate, setFDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Notice form
  const [nTitle, setNTitle] = useState('');
  const [nContent, setNContent] = useState('');
  const [nPriority, setNPriority] = useState<AnnouncementPriority>('NORMAL');

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [gRes, fRes, aRes, sRes] = await Promise.all([
        erpApi.getGrades(),
        erpApi.listFeeInvoices(),
        erpApi.listAnnouncements(),
        erpApi.listSubjects(),
      ]);
      setGradesData(gRes);
      setFeesData(fRes);
      setAnnouncements(aRes);
      setSubjects(sRes);
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load grades & fees');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      erpApi.getGrades(),
      erpApi.listFeeInvoices(),
      erpApi.listAnnouncements(),
      erpApi.listSubjects(),
    ])
      .then(([gRes, fRes, aRes, sRes]) => {
        if (!active) return;
        setGradesData(gRes);
        setFeesData(fRes);
        setAnnouncements(aRes);
        setSubjects(sRes);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load grades & fees');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRecordGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.recordGrade({
        studentId: gStudentId,
        subjectId: gSubjectId,
        title: gTitle.trim(),
        assessmentType: gType,
        score: Number(gScore),
        maxScore: Number(gMaxScore),
      });
      setSuccessMsg('Grade recorded successfully.');
      setGTitle('');
      setGradeModalOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record grade');
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.createFeeInvoice({
        studentId: fStudentId,
        title: fTitle.trim(),
        category: fCategory,
        amount: Number(fAmount),
        dueDate: fDueDate,
      });
      setSuccessMsg('Fee invoice created.');
      setFTitle('');
      setFeeModalOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create fee invoice');
    }
  };

  const handleMarkPaid = async (invoiceId: string) => {
    try {
      await erpApi.updateFeePayment(invoiceId, {
        status: 'PAID',
        paymentReference: `TXN-${invoiceId.slice(-6).toUpperCase()}`,
      });
      setSuccessMsg('Invoice marked as PAID.');
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update payment');
    }
  };

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.createAnnouncement({
        title: nTitle.trim(),
        content: nContent.trim(),
        priority: nPriority,
      });
      setSuccessMsg('Announcement published.');
      setNTitle('');
      setNContent('');
      setNoticeModalOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish notice');
    }
  };

  return (
    <Box className="flex flex-col gap-5">
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Grades, Fee Invoices & School Notices</Typography>
          <Typography variant="body2" color="text.secondary">
            Report cards, tuition billing, and official school announcements
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {canGrade && (
            <Button variant="outlined" color="inherit" size="small" startIcon={<AddIcon />} onClick={() => setNoticeModalOpen(true)} sx={{ borderColor: 'divider' }}>
              Post Notice
            </Button>
          )}
          {canManageFees && (
            <Button variant="outlined" color="inherit" size="small" startIcon={<AddIcon />} onClick={() => setFeeModalOpen(true)} sx={{ borderColor: 'divider' }}>
              New Invoice
            </Button>
          )}
          {canGrade && (
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setGradeModalOpen(true)}>
              Record Grade
            </Button>
          )}
        </Box>
      </Box>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>}
      {successMsg && <Alert severity="success" onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
        {[
          { label: 'Assessments', val: gradesData?.summary.totalAssessments ?? 0 },
          { label: 'Average Score', val: `${gradesData?.summary.averagePercentage ?? 0}%` },
          { label: 'Total Paid', val: `INR ${feesData?.summary.totalPaid ?? 0}` },
          { label: 'Outstanding Fees', val: `INR ${feesData?.summary.totalOutstanding ?? 0}` },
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
            <Tab label={`Grades & Report Cards (${gradesData?.grades.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
            <Tab label={`Fee Invoices (${feesData?.invoices.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
            <Tab label={`School Notices (${announcements.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
          </Tabs>
        </Box>

        {loading ? (
          <Box sx={{ py: 5, textAlign: 'center' }}><CircularProgress size={30} /></Box>
        ) : (
          <>
            {subTab === 0 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 640 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Subject</TableCell>
                      <TableCell>Assessment</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Score</TableCell>
                      <TableCell>Grade</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(gradesData?.grades || []).length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>No grades recorded yet.</TableCell></TableRow>
                    ) : (gradesData?.grades || []).map((g) => (
                      <TableRow key={g._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{g.studentId?.fullName}</TableCell>
                        <TableCell>{g.subjectId?.name} ({g.subjectId?.code})</TableCell>
                        <TableCell>{g.title}</TableCell>
                        <TableCell><Chip label={g.assessmentType} size="small" variant="outlined" /></TableCell>
                        <TableCell>{g.score} / {g.maxScore}</TableCell>
                        <TableCell><Chip label={g.letterGrade} size="small" variant="outlined" color="primary" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 1 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 640 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Invoice</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Due Date</TableCell>
                      <TableCell>Status</TableCell>
                      {canManageFees && <TableCell align="right">Action</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(feesData?.invoices || []).length === 0 ? (
                      <TableRow><TableCell colSpan={canManageFees ? 7 : 6} align="center" sx={{ py: 3, color: 'text.secondary' }}>No invoices found.</TableCell></TableRow>
                    ) : (feesData?.invoices || []).map((inv) => (
                      <TableRow key={inv._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{inv.studentId?.fullName}</TableCell>
                        <TableCell>{inv.title}</TableCell>
                        <TableCell>{inv.category}</TableCell>
                        <TableCell>INR {inv.amount}</TableCell>
                        <TableCell>{new Date(inv.dueDate).toISOString().split('T')[0]}</TableCell>
                        <TableCell>
                          <Chip label={inv.status} size="small" variant="outlined" color={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'error' : 'warning'} />
                        </TableCell>
                        {canManageFees && (
                          <TableCell align="right">
                            {inv.status !== 'PAID' ? (
                              <Button size="small" variant="outlined" startIcon={<CheckIcon />} onClick={() => handleMarkPaid(inv._id)} sx={{ whiteSpace: 'nowrap' }}>
                                Mark Paid
                              </Button>
                            ) : (
                              <Typography variant="caption" color="text.secondary">{inv.paymentReference || 'Settled'}</Typography>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 2 && (
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {announcements.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                    No school notices published yet.
                  </Typography>
                ) : announcements.map((a) => (
                  <Paper key={a._id} elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5, gap: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{a.title}</Typography>
                      <Chip label={a.priority} size="small" variant="outlined" color={a.priority === 'URGENT' ? 'error' : a.priority === 'IMPORTANT' ? 'warning' : 'default'} />
                    </Box>
                    <Typography variant="body2" color="text.secondary">{a.content}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      Posted by {a.authorName} ({a.authorRole})
                    </Typography>
                  </Paper>
                ))}
              </Box>
            )}
          </>
        )}
      </Paper>

      <Dialog open={gradeModalOpen} onClose={() => setGradeModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleRecordGrade}>
          <DialogTitle sx={{ fontWeight: 700 }}>Record Student Grade</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField select slotProps={{ select: { native: true } }} label="Student" size="small" required value={gStudentId} onChange={(e) => setGStudentId(e.target.value)}>
              <option value="">-- Select Student --</option>
              {students.map((s) => <option key={s._id} value={s._id}>{s.fullName} ({s.classGrade || 'Student'})</option>)}
            </TextField>
            <TextField select slotProps={{ select: { native: true } }} label="Subject" size="small" required value={gSubjectId} onChange={(e) => setGSubjectId(e.target.value)}>
              <option value="">-- Select Subject --</option>
              {subjects.map((sub) => <option key={sub._id} value={sub._id}>{sub.name} ({sub.code})</option>)}
            </TextField>
            <TextField label="Assessment Title" placeholder="e.g. Midterm Exam" size="small" required value={gTitle} onChange={(e) => setGTitle(e.target.value)} />
            <TextField select slotProps={{ select: { native: true } }} label="Type" size="small" value={gType} onChange={(e) => setGType(e.target.value as AssessmentType)}>
              <option value="EXAM">EXAM</option>
              <option value="QUIZ">QUIZ</option>
              <option value="ASSIGNMENT">ASSIGNMENT</option>
              <option value="PROJECT">PROJECT</option>
            </TextField>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField label="Score" type="number" size="small" required value={gScore} onChange={(e) => setGScore(e.target.value)} />
              <TextField label="Max Score" type="number" size="small" required value={gMaxScore} onChange={(e) => setGMaxScore(e.target.value)} />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setGradeModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained">Save Grade</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={feeModalOpen} onClose={() => setFeeModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateInvoice}>
          <DialogTitle sx={{ fontWeight: 700 }}>Create Fee Invoice</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField select slotProps={{ select: { native: true } }} label="Student" size="small" required value={fStudentId} onChange={(e) => setFStudentId(e.target.value)}>
              <option value="">-- Select Student --</option>
              {students.map((s) => <option key={s._id} value={s._id}>{s.fullName}</option>)}
            </TextField>
            <TextField label="Invoice Title" placeholder="Term 2 Tuition" size="small" required value={fTitle} onChange={(e) => setFTitle(e.target.value)} />
            <TextField select slotProps={{ select: { native: true } }} label="Category" size="small" value={fCategory} onChange={(e) => setFCategory(e.target.value as FeeCategory)}>
              <option value="TUITION">TUITION</option>
              <option value="EXAM">EXAM</option>
              <option value="LAB">LAB</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="OTHER">OTHER</option>
            </TextField>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField label="Amount (INR)" type="number" size="small" required value={fAmount} onChange={(e) => setFAmount(e.target.value)} />
              <TextField label="Due Date" type="date" size="small" required value={fDueDate} onChange={(e) => setFDueDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setFeeModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained">Issue Invoice</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={noticeModalOpen} onClose={() => setNoticeModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handlePostNotice}>
          <DialogTitle sx={{ fontWeight: 700 }}>Publish School Notice</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Title" size="small" required value={nTitle} onChange={(e) => setNTitle(e.target.value)} />
            <TextField select slotProps={{ select: { native: true } }} label="Priority" size="small" value={nPriority} onChange={(e) => setNPriority(e.target.value as AnnouncementPriority)}>
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </TextField>
            <TextField label="Content" multiline rows={3} size="small" required value={nContent} onChange={(e) => setNContent(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setNoticeModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained">Publish</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
