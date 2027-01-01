'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Box } from '@mui/material';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { MuiSchoolTenantsSection } from '@/components/erp/MuiSchoolTenantsSection';
import { MuiSuperAdminDashboard } from '@/components/mui/MuiSuperAdminDashboard';
import { useAppContext } from '@/components/providers/AppProviders';
import { ROLE_ROUTE_MAP } from '@/lib/types';

export default function SuperAdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentUser, handleAuthSuccess } = useAppContext();

  return (
    <RoleGuardShell allowedRoles={['SUPER_ADMIN']}>
      {currentUser && (
        <Box className="flex flex-col gap-6">
          <MuiSchoolTenantsSection
            onUpdated={() => {
              void queryClient.invalidateQueries();
            }}
          />
          <MuiSuperAdminDashboard
            currentUser={currentUser}
            onRefreshAll={() => {
              void queryClient.invalidateQueries();
            }}
            onAuthSuccess={(targetUser) => {
              handleAuthSuccess(targetUser, true);
              router.replace(ROLE_ROUTE_MAP[targetUser.role]);
            }}
          />
        </Box>
      )}
    </RoleGuardShell>
  );
}
