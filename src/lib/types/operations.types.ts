import type { Teacher } from './session.types';
import type { User } from './auth.types';
import type { AttendanceStatus, ClassSection, Subject } from './academic.types';

export type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT';

export interface TimetableSlotRecord {
  _id: string;
  schoolId: string;
  academicYearId: string;
  classSectionId: Pick<ClassSection, '_id' | 'grade' | 'section' | 'room'> | string;
  subjectId: Pick<Subject, '_id' | 'name' | 'code' | 'department'> | string;
  teacherId: Pick<Teacher, '_id' | 'fullName' | 'email' | 'specialization'> | string;
  substituteTeacherId?: Pick<Teacher, '_id' | 'fullName' | 'email'> | string | null;
  dayOfWeek: DayOfWeek;
  periodNo: number;
  startTime: string;
  endTime: string;
  room: string;
  createdAt?: string;
}

export interface CreateTimetableSlotPayload {
  academicYearId?: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  substituteTeacherId?: string | null;
  dayOfWeek: DayOfWeek;
  periodNo: number;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface BulkAttendancePayload {
  date: string;
  classSectionId: string;
  periodNo?: number;
  subjectId?: string | null;
  records: Array<{
    studentId: string;
    status: AttendanceStatus;
    remarks?: string;
  }>;
}

export interface StudentAttendanceSummaryResponse {
  student: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>;
  summary: {
    totalRecords: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendanceRate: number;
  };
  monthlyBreakdown: Array<{
    _id: { month: string; status: AttendanceStatus };
    count: number;
  }>;
}

export interface DailyAttendancePoint {
  date: string;
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  attendanceRate: number;
}

export interface SchoolDailyAttendanceResponse {
  schoolId: string;
  days: number;
  dailySeries: DailyAttendancePoint[];
}

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveRequestRecord {
  _id: string;
  schoolId: string;
  applicantId: Pick<User, '_id' | 'fullName' | 'email' | 'role' | 'classGrade'> | string;
  applicantRole: 'STUDENT' | 'TEACHER';
  classSectionId?: Pick<ClassSection, '_id' | 'grade' | 'section'> | string | null;
  approverId?: Pick<User, '_id' | 'fullName' | 'email' | 'role'> | string | null;
  approverRole: 'TEACHER' | 'PRINCIPAL';
  fromDate: string;
  toDate: string;
  reason: string;
  status: LeaveStatus;
  markAbsentOnApproval: boolean;
  reviewComment: string;
  reviewedBy?: Pick<User, '_id' | 'fullName' | 'email' | 'role'> | string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface CreateLeavePayload {
  classSectionId?: string | null;
  fromDate: string;
  toDate: string;
  reason: string;
  markAbsentOnApproval?: boolean;
}

export interface ReviewLeavePayload {
  status: 'APPROVED' | 'REJECTED';
  reviewComment?: string;
  markAbsentOnApproval?: boolean;
}

export interface DecoupledResourceRecord {
  _id: string;
  schoolId: string;
  classSectionId?: Pick<ClassSection, '_id' | 'grade' | 'section'> | string | null;
  subjectId?: Pick<Subject, '_id' | 'name' | 'code'> | string | null;
  sessionId?: string | null;
  resourceType: 'NOTE' | 'VIDEO' | 'DOCUMENT';
  title: string;
  description: string;
  content: string;
  objectKey?: string | null;
  externalUrl: string;
  mimeType: string;
  fileSizeBytes: number;
  duration: string;
  authorName: string;
  createdAt: string;
}
