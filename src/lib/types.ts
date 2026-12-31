export type UserRole = 'SUPER_ADMIN' | 'PRINCIPAL' | 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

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

export interface Teacher {
  _id: string;
  fullName: string;
  email: string;
  specialization: string;
  experience: number;
  organization?: string;
  assignedClasses?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LectureNote {
  _id?: string;
  title: string;
  content: string;
  authorName?: string;
  createdAt?: string;
}

export interface VideoLecture {
  _id?: string;
  title: string;
  videoUrl: string;
  duration?: string;
  description?: string;
  uploadedAt?: string;
}

export interface SubjectDocument {
  _id?: string;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSize?: string;
  uploadedAt?: string;
}

export interface Session {
  _id: string;
  teacherId: string | Teacher;
  userId: string | User | null;
  startTime: string;
  endTime: string;
  status: 'AVAILABLE' | 'BOOKED' | 'COMPLETED';
  completedAt: string | null;
  teacher?: Teacher;
  user?: User;
  notes?: LectureNote[];
  videoLectures?: VideoLecture[];
  documents?: SubjectDocument[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationMetadata {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AvailableSessionsResponse {
  date: string;
  totalAvailable: number;
  pagination?: PaginationMetadata;
  sessions: Session[];
}

export interface UserSessionsResponse {
  user: User;
  upcomingSessions: Session[];
  completedSessions: Session[];
}

export interface TeacherSessionsResponse {
  teacher: Teacher;
  availableSessions: Session[];
  bookedSessions: Session[];
  completedSessions: Session[];
  metrics: {
    totalAvailable: number;
    totalBooked: number;
    totalCompleted: number;
    totalSessions: number;
  };
}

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
  schools?: import('./erpTypes').School[];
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
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface GoogleLoginPayload {
  idToken?: string;
  accessToken?: string;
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

export type NotificationType =
  | 'ACADEMIC_RESOURCE'
  | 'ADMIN_UPDATE'
  | 'SESSION_BOOKED'
  | 'SESSION_SCHEDULED'
  | 'SESSION_COMPLETED'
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
