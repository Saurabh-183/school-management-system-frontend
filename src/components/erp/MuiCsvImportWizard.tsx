'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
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
import {
  CheckCircle as CommitIcon,
  Preview as DryRunIcon,
  UploadFile as UploadIcon,
} from '@mui/icons-material';
import { academicApi } from '@/lib/academicApi';
import { CsvImportResult } from '@/lib/types';
import { useAppContext } from '@/components/providers/AppProviders';

const SAMPLE_CSV = [
  'fullName,email,phone,rollNo,admissionNo,grade,section,parentName,parentEmail,parentPhone',
  'Riya Deshpande,riya.dps27@example.com,+919876543901,21,DPS2027-021,Class 12,A,Suresh Deshpande,suresh.parent27@example.com,+919876543902',
  'Karan Malhotra,karan.dps27@example.com,+919876543903,22,DPS2027-022,Class 11,A,Meena Malhotra,meena.parent27@example.com,+919876543904',
].join('\n');

export function MuiCsvImportWizard() {
  const queryClient = useQueryClient();
  const { notify } = useAppContext();

  const [csvText, setCsvText] = useState<string>(SAMPLE_CSV);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [preview, setPreview] = useState<CsvImportResult | null>(null);

  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => academicApi.listAcademicYears(),
  });
  const sectionsQuery = useQuery({
    queryKey: ['class-sections'],
    queryFn: () => academicApi.listClassSections(),
  });

  const activeYearId = yearsQuery.data?.find((y) => y.isActive)?._id || yearsQuery.data?.[0]?._id;
  const sections = sectionsQuery.data || [];

  const dryRunMutation = useMutation({
    mutationFn: () =>
      academicApi.importStudentsCsv({
        csvText,
        dryRun: true,
        academicYearId: activeYearId,
        classSectionId: selectedSectionId || undefined,
      }),
    onSuccess: (res) => {
      setPreview(res);
      if (res.errorCount > 0) {
        notify('error', `Dry-run found ${res.errorCount} invalid row(s). Fix them before committing.`);
      } else {
        notify('success', `Dry-run validated all ${res.validCount} row(s). Ready to commit.`);
      }
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Dry-run validation failed');
    },
  });

  const commitMutation = useMutation({
    mutationFn: () =>
      academicApi.importStudentsCsv({
        csvText,
        dryRun: false,
        academicYearId: activeYearId,
        classSectionId: selectedSectionId || undefined,
      }),
    onSuccess: async (res) => {
      setPreview(res);
      notify('success', `Imported ${res.committedCount} student enrollment(s).`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['enrollments'] }),
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['principal-overview'] }),
      ]);
    },
    onError: (err: unknown) => {
      notify('error', err instanceof Error ? err.message : 'Commit failed');
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setPreview(null);
      }
    };
    reader.readAsText(file);
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            CSV Student Import Wizard (Dry-Run Validation + Commit)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Required columns: fullName, email, phone, rollNo, admissionNo (optional: grade, section, parentName, parentEmail, parentPhone)
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" onClick={() => { setCsvText(SAMPLE_CSV); setPreview(null); }}>
            Load Sample CSV
          </Button>
          <Button component="label" variant="outlined" size="small" startIcon={<UploadIcon />}>
            Upload .CSV
            <input type="file" hidden accept=".csv,text/csv" onChange={handleFileUpload} />
          </Button>
        </Box>
      </Box>

      <Box className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
        <TextField
          select
          label="Default Class Section (if omitted in row)"
          size="small"
          value={selectedSectionId}
          onChange={(e) => setSelectedSectionId(e.target.value)}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        >
          <option value="">Match by grade + section columns</option>
          {sections.map((s) => (
            <option key={s._id} value={s._id}>
              {s.grade} - {s.section}
            </option>
          ))}
        </TextField>

        <Button
          variant="contained"
          startIcon={<DryRunIcon />}
          disabled={dryRunMutation.isPending || !csvText.trim()}
          onClick={() => dryRunMutation.mutate()}
        >
          {dryRunMutation.isPending ? 'Validating...' : '1. Run Dry-Run Preview'}
        </Button>

        <Button
          variant="contained"
          color="success"
          startIcon={<CommitIcon />}
          disabled={
            commitMutation.isPending ||
            !preview ||
            !preview.dryRun ||
            preview.errorCount > 0 ||
            preview.validCount === 0
          }
          onClick={() => commitMutation.mutate()}
        >
          {commitMutation.isPending ? 'Committing...' : `2. Commit ${preview?.validCount || 0} Students`}
        </Button>
      </Box>

      <TextField
        label="CSV Content"
        multiline
        rows={6}
        fullWidth
        value={csvText}
        onChange={(e) => {
          setCsvText(e.target.value);
          setPreview(null);
        }}
        sx={{ mb: 3 }}
      />

      {preview && (
        <Box className="flex flex-col gap-3">
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={`Total Rows: ${preview.totalRows}`} />
            <Chip label={`Valid: ${preview.validCount}`} color="success" />
            <Chip label={`Errors: ${preview.errorCount}`} color={preview.errorCount > 0 ? 'error' : 'default'} />
            {!preview.dryRun && (
              <Chip label={`Committed: ${preview.committedCount}`} color="primary" />
            )}
          </Box>

          {preview.errors.length > 0 && (
            <Alert severity="error">
              Fix the highlighted row errors below before committing the import.
            </Alert>
          )}

          {preview.errors.length > 0 && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Row #</TableCell>
                    <TableCell>Student / Email</TableCell>
                    <TableCell>Validation Errors</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {preview.errors.map((errRow) => (
                    <TableRow key={errRow.rowNumber} sx={{ bgcolor: 'rgba(239, 68, 68, 0.08)' }}>
                      <TableCell sx={{ fontWeight: 700 }}>Row {errRow.rowNumber}</TableCell>
                      <TableCell>
                        {errRow.raw.fullName || '—'} ({errRow.raw.email || 'no email'})
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {errRow.errors.map((msg, i) => (
                            <Chip key={i} size="small" color="error" label={msg} />
                          ))}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {preview.validRows.length > 0 && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Row #</TableCell>
                    <TableCell>Full Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Roll / Adm No</TableCell>
                    <TableCell>Section</TableCell>
                    <TableCell>Parent Link</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {preview.validRows.map((row) => (
                    <TableRow key={row.rowNumber}>
                      <TableCell>{row.rowNumber}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.fullName}</TableCell>
                      <TableCell>{row.email}</TableCell>
                      <TableCell>
                        {row.rollNo} / {row.admissionNo}
                      </TableCell>
                      <TableCell>
                        {row.grade} - {row.section}
                      </TableCell>
                      <TableCell>{row.parentEmail || 'None'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}
    </Paper>
  );
}
