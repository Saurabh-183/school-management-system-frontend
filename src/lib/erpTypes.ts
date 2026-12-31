import { Teacher, User, Session, UserRole } from './types';

export interface School {
  _id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  principalId?: Pick<User, '_id' | 'fullName' | 'email' | 'phone'> | string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  updatedAt?: string;
}

export interface Classroom {
  _id: string;
  schoolId: string;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: Pick<Teacher, '_id' | 'fullName' | 'email' | 'specialization'> | null;
  capacity: number;
  createdAt?: string;
}

export interface Subject {
  _id: string;
  schoolId: string;
  name: string;
  code: string;
  classroomId?: Pick<Classroom, '_id' | 'name' | 'section'> | null;
  teacherId?: Pick<Teacher, '_id' | 'fullName' | 'email' | 'specialization'> | null;
  credits: number;
  createdAt?: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecord {
  _id: string;
  schoolId: string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>;
  classroomId?: Pick<Classroom, '_id' | 'name' | 'section'> | null;
  subjectId?: Pick<Subject, '_id' | 'name' | 'code'> | null;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceResponse {
  records: AttendanceRecord[];
  summary: {
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    rate: number;
  };
}

export type AssessmentType = 'EXAM' | 'QUIZ' | 'ASSIGNMENT' | 'PROJECT';

export interface GradeRecord {
  _id: string;
  schoolId: string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>;
  subjectId: Pick<Subject, '_id' | 'name' | 'code'>;
  classroomId?: Pick<Classroom, '_id' | 'name' | 'section'> | null;
  title: string;
  assessmentType: AssessmentType;
  score: number;
  maxScore: number;
  letterGrade: string;
  remarks?: string;
  term: string;
  gradedAt: string;
}

export interface GradesResponse {
  grades: GradeRecord[];
  summary: {
    totalAssessments: number;
    averagePercentage: number;
  };
}

export type FeeCategory = 'TUITION' | 'EXAM' | 'LAB' | 'TRANSPORT' | 'OTHER';
export type FeeStatus = 'PENDING' | 'PAID' | 'OVERDUE';

export interface FeeInvoiceRecord {
  _id: string;
  schoolId: string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>;
  title: string;
  category: FeeCategory;
  amount: number;
  dueDate: string;
  status: FeeStatus;
  paidAt?: string | null;
  paymentReference?: string | null;
  createdAt?: string;
}

export interface FeeInvoicesResponse {
  invoices: FeeInvoiceRecord[];
  summary: {
    totalBilled: number;
    totalPaid: number;
    totalOutstanding: number;
  };
}

export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';

export interface AnnouncementRecord {
  _id: string;
  schoolId: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  targetRoles: UserRole[];
  classroomId?: Pick<Classroom, '_id' | 'name' | 'section'> | null;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface PrincipalOverviewResponse {
  school: School | null;
  metrics: {
    totalAdmins: number;
    totalTeachers: number;
    totalStudents: number;
    totalParents: number;
    totalClassrooms: number;
    totalSubjects: number;
    totalSessions: number;
    availableSessions: number;
    bookedSessions: number;
    completedSessions: number;
    attendanceRate: number;
    feeCollectionRate: number;
    outstandingFees: number;
  };
  admins: User[];
  teachers: Teacher[];
  students: User[];
  parents: Array<Omit<User, 'studentIds'> & { studentIds?: Array<Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>> }>;
  classrooms: Classroom[];
  subjects: Subject[];
  recentSessions: Session[];
  announcements: AnnouncementRecord[];
}

export interface ParentOverviewResponse {
  parent: User;
  children: Array<Pick<User, '_id' | 'fullName' | 'email' | 'phone' | 'classGrade' | 'organization'>>;
  metrics: {
    linkedStudents: number;
    upcomingSessions: number;
    attendanceRate: number;
    averageGradePercentage: number;
    outstandingFees: number;
  };
  sessions: Session[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  invoices: FeeInvoiceRecord[];
  announcements: AnnouncementRecord[];
}

export interface CreateSchoolPayload {
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface AssignPrincipalPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  schoolId: string;
}

export interface CreateClassroomPayload {
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string | null;
  capacity?: number;
}

export interface CreateSubjectPayload {
  name: string;
  code: string;
  classroomId?: string | null;
  teacherId?: string | null;
  credits?: number;
}

export interface MarkAttendancePayload {
  date: string;
  classroomId?: string | null;
  subjectId?: string | null;
  records: Array<{
    studentId: string;
    status: AttendanceStatus;
    remarks?: string;
  }>;
}

export interface RecordGradePayload {
  studentId: string;
  subjectId: string;
  classroomId?: string | null;
  title: string;
  assessmentType: AssessmentType;
  score: number;
  maxScore: number;
  remarks?: string;
  term?: string;
}

export interface CreateFeeInvoicePayload {
  studentId: string;
  title: string;
  category: FeeCategory;
  amount: number;
  dueDate: string;
}

export interface CreateAnnouncementPayload {
  title: string;
  content: string;
  priority: AnnouncementPriority;
  targetRoles?: UserRole[];
}

export interface CreateParentPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  studentIds: string[];
}
