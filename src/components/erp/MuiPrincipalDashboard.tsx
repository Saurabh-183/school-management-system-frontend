'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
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
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AccountBalance as PrincipalIcon,
  Add as AddIcon,
  Campaign as NoticeIcon,
  FamilyRestroom as ParentIcon,
  PersonAdd as PersonAddIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { User } from '@/lib/types';
import { erpApi } from '@/lib/erpApi';
import { api } from '@/lib/api';
import { PrincipalOverviewResponse } from '@/lib/erpTypes';

interface MuiPrincipalDashboardProps {
  currentUser: User;
  onRefreshAll: () => void;
}

export function MuiPrincipalDashboard({ currentUser, onRefreshAll }: MuiPrincipalDashboardProps) {
  const [data, setData] = useState<PrincipalOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<number>(0);

  // Dialog states
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [parentOpen, setParentOpen] = useState<boolean>(false);
  const [noticeOpen, setNoticeOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Add Admin form
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admPhone, setAdmPhone] = useState('');
  const [admPassword, setAdmPassword] = useState('');

  // Add Parent form
  const [parName, setParName] = useState('');
  const [parEmail, setParEmail] = useState('');
  const [parPhone, setParPhone] = useState('');
  const [parPassword, setParPassword] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');

  // Add Announcement form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePriority, setNoticePriority] = useState<'NORMAL' | 'IMPORTANT' | 'URGENT'>('NORMAL');

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await erpApi.getPrincipalOverview();
      setData(res);
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load principal overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    erpApi
      .getPrincipalOverview()
      .then((res) => {
        if (!active) return;
        setData(res);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load principal overview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.createAdmin({
        fullName: admName.trim(),
        email: admEmail.trim(),
        phone: admPhone.trim() || '+919876543210',
        password: admPassword,
        organization: data?.school?.name || currentUser.organization || 'School Campus',
      });
      setSuccessMsg(`School Admin '${admName}' created.`);
      setAdmName('');
      setAdmEmail('');
      setAdmPhone('');
      setAdmPassword('');
      setAdminOpen(false);
      await loadOverview();
      onRefreshAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateParent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await erpApi.createParent({
        fullName: parName.trim(),
        email: parEmail.trim(),
        phone: parPhone.trim() || '+919876543250',
        password: parPassword,
        studentIds: selectedChildId ? [selectedChildId] : [],
      });
      setSuccessMsg(`Parent '${parName}' created.`);
      setParName('');
      setParEmail('');
      setParPhone('');
      setParPassword('');
      setSelectedChildId('');
      setParentOpen(false);
      await loadOverview();
      onRefreshAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create parent');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await erpApi.createAnnouncement({
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        priority: noticePriority,
      });
      setSuccessMsg('Announcement published to your school.');
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeOpen(false);
      await loadOverview();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish announcement');
    } finally {
      setSubmitting(false);
    }
  };

  const metrics = data?.metrics;

  return (
    <Box className="flex flex-col gap-6">
      <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
            <Avatar sx={{ width: 44, height: 44, bgcolor: 'action.hover', color: 'text.primary', border: '1px solid', borderColor: 'divider' }}>
              <PrincipalIcon fontSize="small" />
            </Avatar>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {data?.school?.name || currentUser.organization || 'School Campus'}
                </Typography>
                <Chip label="Principal" size="small" variant="outlined" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {currentUser.fullName} ({currentUser.email}) • School-wide operations & academics
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={loadOverview} sx={{ border: '1px solid', borderColor: 'divider' }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Button variant="outlined" color="inherit" size="small" startIcon={<NoticeIcon fontSize="small" />} onClick={() => setNoticeOpen(true)} sx={{ borderColor: 'divider' }}>
              Post Notice
            </Button>
            <Button variant="outlined" color="inherit" size="small" startIcon={<ParentIcon fontSize="small" />} onClick={() => setParentOpen(true)} sx={{ borderColor: 'divider' }}>
              Add Parent
            </Button>
            <Button variant="contained" size="small" startIcon={<PersonAddIcon fontSize="small" />} onClick={() => setAdminOpen(true)}>
              Add School Admin
            </Button>
          </Box>
        </Box>
      </Paper>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>}
      {successMsg && <Alert severity="success" onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>}

      {loading ? (
        <Box sx={{ py: 6, textAlign: 'center' }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' }, gap: 2 }}>
            {[
              { label: 'Admins', val: metrics?.totalAdmins ?? 0 },
              { label: 'Teachers', val: metrics?.totalTeachers ?? 0 },
              { label: 'Students', val: metrics?.totalStudents ?? 0 },
              { label: 'Parents', val: metrics?.totalParents ?? 0 },
              { label: 'Attendance', val: `${metrics?.attendanceRate ?? 0}%` },
              { label: 'Fees Collected', val: `${metrics?.feeCollectionRate ?? 100}%` },
            ].map((item) => (
              <Card key={item.label} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {item.label}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>
                    {item.val}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2.5, overflow: 'hidden' }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
              <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} variant="scrollable" scrollButtons="auto">
                <Tab label={`School Admins (${data?.admins.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Teachers (${data?.teachers.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Parents (${data?.parents.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                <Tab label={`Notices (${data?.announcements.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
              </Tabs>
            </Box>

            {subTab === 0 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Admin Name</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Phone</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data?.admins || []).map((adm) => (
                      <TableRow key={adm._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{adm.fullName}</TableCell>
                        <TableCell>{adm.email}</TableCell>
                        <TableCell>{adm.phone}</TableCell>
                        <TableCell><Chip label={adm.accountStatus || 'ACTIVE'} size="small" variant="outlined" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 1 && (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Teacher</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Specialization</TableCell>
                      <TableCell>Experience</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data?.teachers || []).map((t) => (
                      <TableRow key={t._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{t.fullName}</TableCell>
                        <TableCell>{t.email}</TableCell>
                        <TableCell>{t.specialization}</TableCell>
                        <TableCell>{t.experience} yrs</TableCell>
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
                      <TableCell>Parent / Guardian</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Phone</TableCell>
                      <TableCell>Linked Students</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data?.parents || []).map((p) => (
                      <TableRow key={p._id} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{p.fullName}</TableCell>
                        <TableCell>{p.email}</TableCell>
                        <TableCell>{p.phone}</TableCell>
                        <TableCell>
                          {(p.studentIds || []).map((s) => (
                            <Chip key={s._id} label={`${s.fullName} (${s.classGrade || 'Student'})`} size="small" variant="outlined" sx={{ mr: 0.5 }} />
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {subTab === 3 && (
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {(data?.announcements || []).map((a) => (
                  <Paper key={a._id} elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{a.title}</Typography>
                      <Chip label={a.priority} size="small" variant="outlined" color={a.priority === 'URGENT' ? 'error' : a.priority === 'IMPORTANT' ? 'warning' : 'default'} />
                    </Box>
                    <Typography variant="body2" color="text.secondary">{a.content}</Typography>
                  </Paper>
                ))}
              </Box>
            )}
          </Paper>
        </>
      )}

      {/* Add Admin Dialog */}
      <Dialog open={adminOpen} onClose={() => setAdminOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateAdmin}>
          <DialogTitle sx={{ fontWeight: 700 }}>Add School Admin</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Full Name" size="small" required value={admName} onChange={(e) => setAdmName(e.target.value)} />
            <TextField label="Email" type="email" size="small" required value={admEmail} onChange={(e) => setAdmEmail(e.target.value)} />
            <TextField label="Phone" size="small" value={admPhone} onChange={(e) => setAdmPhone(e.target.value)} />
            <TextField label="Password" type="password" size="small" required value={admPassword} onChange={(e) => setAdmPassword(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setAdminOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting} startIcon={<AddIcon />}>Create Admin</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Add Parent Dialog */}
      <Dialog open={parentOpen} onClose={() => setParentOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateParent}>
          <DialogTitle sx={{ fontWeight: 700 }}>Add Parent & Link Student</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Parent Full Name" size="small" required value={parName} onChange={(e) => setParName(e.target.value)} />
            <TextField label="Email" type="email" size="small" required value={parEmail} onChange={(e) => setParEmail(e.target.value)} />
            <TextField label="Phone" size="small" value={parPhone} onChange={(e) => setParPhone(e.target.value)} />
            <TextField label="Password" type="password" size="small" required value={parPassword} onChange={(e) => setParPassword(e.target.value)} />
            <TextField
              select
              slotProps={{ select: { native: true } }}
              label="Link Student"
              size="small"
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
            >
              <option value="">-- Select Student (Optional) --</option>
              {(data?.students || []).map((st) => (
                <option key={st._id} value={st._id}>{st.fullName} ({st.classGrade || 'Student'})</option>
              ))}
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setParentOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting} startIcon={<AddIcon />}>Create Parent</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Post Announcement Dialog */}
      <Dialog open={noticeOpen} onClose={() => setNoticeOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleCreateNotice}>
          <DialogTitle sx={{ fontWeight: 700 }}>Post School Notice</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="Title" size="small" required value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} />
            <TextField
              select
              slotProps={{ select: { native: true } }}
              label="Priority"
              size="small"
              value={noticePriority}
              onChange={(e) => setNoticePriority(e.target.value as 'NORMAL' | 'IMPORTANT' | 'URGENT')}
            >
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </TextField>
            <TextField label="Message" multiline rows={3} size="small" required value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setNoticeOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>Publish</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
