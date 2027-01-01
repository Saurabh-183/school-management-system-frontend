'use client';

import React, { useState } from 'react';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import {
  AccountBalance as CommandIcon,
  EventBusy as OperationsIcon,
} from '@mui/icons-material';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { MuiPrincipalCommandCenter } from '@/components/erp/MuiPrincipalCommandCenter';
import { MuiPrincipalOperationsView } from '@/components/erp/MuiPrincipalOperationsView';
import { useAppContext } from '@/components/providers/AppProviders';

export default function PrincipalPage() {
  const { currentUser } = useAppContext();
  const [tab, setTab] = useState(0);

  return (
    <RoleGuardShell allowedRoles={['PRINCIPAL', 'SUPER_ADMIN']}>
      {currentUser && (
        <Box className="flex flex-col gap-4">
          <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
            <Tabs value={tab} onChange={(_, val) => setTab(val)} variant="scrollable" scrollButtons="auto">
              <Tab icon={<CommandIcon fontSize="small" />} iconPosition="start" label="Command Center & Faculty Load" />
              <Tab icon={<OperationsIcon fontSize="small" />} iconPosition="start" label="Leave Approvals & Attendance Analytics" />
            </Tabs>
          </Paper>

          {tab === 0 && <MuiPrincipalCommandCenter currentUser={currentUser} />}
          {tab === 1 && <MuiPrincipalOperationsView />}
        </Box>
      )}
    </RoleGuardShell>
  );
}
