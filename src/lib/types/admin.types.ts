import type { User, UserRole } from './auth.types';
import type { Session, Teacher } from './session.types';
import type { School } from './academic.types';

export interface AdminMetrics {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalSessions: number;
  availableSessions: number;
  bookedSessions: number;
  completedSessions: number;
}

export interface AdminOverviewResponse {
  metrics: AdminMetrics;
  recentSessions: Session[];
  users: User[];
}

export interface OrganizationSummary {
  name: string;
  adminsCount: number;
  teachersCount: number;
  studentsCount: number;
}

export interface SuperAdminOverviewResponse {
  metrics: {
    totalSchools?: number;
    totalPrincipals?: number;
    totalAdmins: number;
    totalOrganizations: number;
    totalTeachers: number;
    totalStudents: number;
    totalSessions: number;
  };
  schools?: School[];
  principals?: User[];
  admins: User[];
  organizations: OrganizationSummary[];
  teachers: Teacher[];
  students: User[];
  recentSessions: Session[];
}

export interface SchoolOverviewResponse {
  organizationName: string;
  metrics: {
    totalTeachers: number;
    totalStudents: number;
    totalClasses: number;
    totalSessions: number;
  };
  classes: string[];
  teachers: Teacher[];
  students: User[];
  sessions: Session[];
}

export interface CreateAdminPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  organization: string;
  schoolId?: string;
}

export interface CreateTeacherPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  specialization?: string;
  experienceYears?: number;
  assignedClasses?: string[];
  organization?: string;
}

export interface CreateStudentPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  classGrade?: string;
  organization?: string;
}

export interface ActivityLogUser {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  organization: string;
  classGrade: string;
  plainPassword: string;
  isTrial: boolean;
  trialExpiresAt: string | null;
  trialRemainingHours: number | null;
  accountStatus: 'ACTIVE' | 'EXPIRED' | 'DELETED' | 'TRIAL';
  isOnline: boolean;
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  lastActiveAt: string | null;
  createdBy?: string | null;
  createdByName?: string;
  createdByRole?: string;
  createdAt: string;
}

export interface ActivityLogsResponse {
  metrics: {
    totalAccounts: number;
    onlineAccounts: number;
    trialAccounts: number;
    deletedOrExpiredAccounts: number;
    activeAccounts: number;
  };
  logs: ActivityLogUser[];
}

export type NotificationType =
  | 'ACADEMIC_RESOURCE'
  | 'ADMIN_UPDATE'
  | 'SESSION_BOOKED'
  | 'SESSION_SCHEDULED'
  | 'SESSION_COMPLETED'
  | 'LEAVE_UPDATE'
  | 'ATTENDANCE_ALERT'
  | 'TIMETABLE_UPDATE'
  | 'SYSTEM';

export interface AppNotification {
  _id: string;
  recipientId: string;
  senderId?: string | null;
  senderName: string;
  senderRole?: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedSessionId?: string | null;
  relatedResourceType?: 'notes' | 'video' | 'document' | 'session' | 'teacher' | null;
  targetTab?: string | null;
  metadata?: Record<string, unknown>;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}
