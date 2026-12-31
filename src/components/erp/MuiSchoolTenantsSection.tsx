'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, AccountBalance as PrincipalIcon, Business as SchoolIcon } from '@mui/icons-material';
import { erpApi } from '@/lib/erpApi';
import { School } from '@/lib/erpTypes';

interface MuiSchoolTenantsSectionProps {
  onUpdated?: () => void;
}

export function MuiSchoolTenantsSection({ onUpdated }: MuiSchoolTenantsSectionProps) {
  const [schools, setSchools] = useState<School[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [schoolModalOpen, setSchoolModalOpen] = useState(false);
  const [sName, setSName] = useState('');
  const [sCode, setSCode] = useState('');
  const [sAddress, setSAddress] = useState('');
  const [sEmail, setSEmail] = useState('');

  const [principalModalOpen, setPrincipalModalOpen] = useState(false);
  const [pSchoolId, setPSchoolId] = useState('');
  const [pName, setPName] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSchools = useCallback(async () => {
    try {
      const list = await erpApi.listSchools();
      setSchools(list);
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load schools');
    }
  }, []);

  useEffect(() => {
    let active = true;
    erpApi
      .listSchools()
      .then((list) => {
        if (!active) return;
        setSchools(list);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load schools');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await erpApi.createSchool({
        name: sName.trim(),
        code: sCode.trim().toUpperCase(),
        address: sAddress.trim(),
        email: sEmail.trim(),
      });
      setSuccessMsg(`School tenant '${sName}' created.`);
      setSName('');
      setSCode('');
      setSAddress('');
      setSEmail('');
      setSchoolModalOpen(false);
      await loadSchools();
      onUpdated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create school');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignPrincipal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await erpApi.assignPrincipal({
        schoolId: pSchoolId,
        fullName: pName.trim(),
        email: pEmail.trim(),
        phone: pPhone.trim() || '+919876543201',
        password: pPassword,
      });
      setSuccessMsg(`Principal '${pName}' assigned successfully.`);
      setPName('');
      setPEmail('');
      setPPhone('');
      setPPassword('');
      setPrincipalModalOpen(false);
      await loadSchools();
      onUpdated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to assign principal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SchoolIcon fontSize="small" color="primary" />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Multi-Tenant Schools & Principals ({schools.length})
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" color="inherit" size="small" startIcon={<PrincipalIcon fontSize="small" />} onClick={() => setPrincipalModalOpen(true)} sx={{ borderColor: 'divider' }}>
            Assign Principal
          </Button>
          <Button variant="contained" size="small" startIcon={<AddIcon fontSize="small" />} onClick={() => setSchoolModalOpen(true)}>
            Add School Tenant
          </Button>
        </Box>
      </Box>

      {errorMsg && <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setErrorMsg(null)}>{errorMsg}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 1.5 }} onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>}

      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 600 }}>
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>School Name</TableCell>
              <TableCell>Principal</TableCell>
              <TableCell>Address</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {schools.map((sch) => {
              const principalObj = typeof sch.principalId === 'object' && sch.principalId !== null ? sch.principalId : null;
              return (
                <TableRow key={sch._id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{sch.code}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{sch.name}</TableCell>
                  <TableCell>
                    {principalObj ? `${principalObj.fullName} (${principalObj.email})` : 'Unassigned'}
                  </TableCell>
                  <TableCell>{sch.address || '-'}</TableCell>
                  <TableCell>
                    <Chip label={sch.status} size="small" variant="outlined" color={sch.status === 'ACTIVE' ? 'success' : 'default'} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={schoolModalOpen} onClose={() => setSchoolModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleCreateSchool}>
          <DialogTitle sx={{ fontWeight: 700 }}>Create School Tenant</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField label="School Name" placeholder="e.g. St. Xavier Academy" size="small" required value={sName} onChange={(e) => setSName(e.target.value)} />
            <TextField label="School Code" placeholder="SXA01" size="small" required value={sCode} onChange={(e) => setSCode(e.target.value)} />
            <TextField label="Address" size="small" value={sAddress} onChange={(e) => setSAddress(e.target.value)} />
            <TextField label="Contact Email" type="email" size="small" value={sEmail} onChange={(e) => setSEmail(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setSchoolModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>Create School</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={principalModalOpen} onClose={() => setPrincipalModalOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleAssignPrincipal}>
          <DialogTitle sx={{ fontWeight: 700 }}>Assign Principal to School</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
            <TextField select slotProps={{ select: { native: true } }} label="School Tenant" size="small" required value={pSchoolId} onChange={(e) => setPSchoolId(e.target.value)}>
              <option value="">-- Select School --</option>
              {schools.map((sch) => <option key={sch._id} value={sch._id}>{sch.name} ({sch.code})</option>)}
            </TextField>
            <TextField label="Principal Full Name" size="small" required value={pName} onChange={(e) => setPName(e.target.value)} />
            <TextField label="Email" type="email" size="small" required value={pEmail} onChange={(e) => setPEmail(e.target.value)} />
            <TextField label="Phone" size="small" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            <TextField label="Password" type="password" size="small" required value={pPassword} onChange={(e) => setPPassword(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setPrincipalModalOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>Assign Principal</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Paper>
  );
}
