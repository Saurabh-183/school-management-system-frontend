'use client';

import React from 'react';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { MuiPrincipalCommandCenter } from '@/components/erp/MuiPrincipalCommandCenter';
import { useAppContext } from '@/components/providers/AppProviders';

export default function PrincipalPage() {
  const { currentUser } = useAppContext();

  return (
    <RoleGuardShell allowedRoles={['PRINCIPAL', 'SUPER_ADMIN']}>
      {currentUser && <MuiPrincipalCommandCenter currentUser={currentUser} />}
    </RoleGuardShell>
  );
}
