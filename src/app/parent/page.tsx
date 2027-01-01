'use client';

import React from 'react';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { MuiParentDashboard } from '@/components/erp/MuiParentDashboard';
import { useAppContext } from '@/components/providers/AppProviders';

export default function ParentPage() {
  const { currentUser } = useAppContext();

  return (
    <RoleGuardShell allowedRoles={['PARENT', 'SUPER_ADMIN']}>
      {currentUser && <MuiParentDashboard currentUser={currentUser} />}
    </RoleGuardShell>
  );
}
