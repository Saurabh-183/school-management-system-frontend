'use client';

import React from 'react';
import { RoleGuardShell } from '@/components/shell/RoleGuardShell';
import { MuiParentPortal } from '@/components/erp/MuiParentPortal';
import { useAppContext } from '@/components/providers/AppProviders';

export default function ParentPage() {
  const { currentUser } = useAppContext();

  return (
    <RoleGuardShell allowedRoles={['PARENT', 'SUPER_ADMIN']}>
      {currentUser && <MuiParentPortal currentUser={currentUser} />}
    </RoleGuardShell>
  );
}
