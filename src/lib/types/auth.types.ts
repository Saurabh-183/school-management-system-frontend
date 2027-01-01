export type UserRole = 'SUPER_ADMIN' | 'PRINCIPAL' | 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export const ROLE_ROUTE_MAP: Record<UserRole, string> = {
  SUPER_ADMIN: '/super-admin',
  PRINCIPAL: '/principal',
  ADMIN: '/admin',
  TEACHER: '/teacher',
  STUDENT: '/student',
  PARENT: '/parent',
};

export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  schoolId?: string | null;
  teacherId?: string | null;
  classroomId?: string | null;
  studentIds?: string[];
  organization?: string;
  classGrade?: string;
  avatar?: string | null;
  authProvider?: 'local' | 'google';
  plainPassword?: string;
  isTrial?: boolean;
  trialExpiresAt?: string | null;
  trialRemainingHours?: number | null;
  accountStatus?: 'ACTIVE' | 'EXPIRED' | 'DELETED' | 'TRIAL';
  lastLoginAt?: string | null;
  lastLogoutAt?: string | null;
  lastActiveAt?: string | null;
  isOnline?: boolean;
  createdBy?: string | null;
  createdByName?: string;
  createdByRole?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string | null;
  sessionId?: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
  deviceName?: string;
}

export interface GoogleLoginPayload {
  idToken?: string;
  accessToken?: string;
  deviceName?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role?: UserRole;
  organization?: string;
  classGrade?: string;
  teacherId?: string;
  specialization?: string;
  experience?: number;
}
