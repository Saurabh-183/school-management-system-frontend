import type { User, UserRole } from './auth.types';
import type { Teacher } from './session.types';
import type { ClassSection, Subject } from './academic.types';

export interface AssignmentRecord {
  _id: string;
  schoolId: string;
  classSectionId: Pick<ClassSection, '_id' | 'grade' | 'section'> | string;
  subjectId: Pick<Subject, '_id' | 'name' | 'code'> | string;
  teacherId: Pick<Teacher, '_id' | 'fullName' | 'email'> | string;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  attachmentKey?: string | null;
  allowLateSubmission: boolean;
  createdAt?: string;
}

export interface SubmissionRecord {
  _id: string;
  schoolId: string;
  assignmentId: Pick<AssignmentRecord, '_id' | 'title' | 'dueDate' | 'maxMarks'> | string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'> | string;
  objectKey: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  notes: string;
  submittedAt: string;
  isLate: boolean;
  status: 'SUBMITTED' | 'LATE' | 'GRADED';
  marksAwarded?: number | null;
  feedback: string;
  gradedAt?: string | null;
}

export type ExamWorkflowStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED';

export interface ExamRecord {
  _id: string;
  schoolId: string;
  academicYearId: { _id: string; label: string; isActive: boolean } | string;
  classSectionId: Pick<ClassSection, '_id' | 'grade' | 'section'> | string;
  name: string;
  term: string;
  examDate: string;
}

export interface ExamResultRecord {
  _id: string;
  schoolId: string;
  examId: Pick<ExamRecord, '_id' | 'name' | 'term' | 'examDate'> | string;
  classSectionId: Pick<ClassSection, '_id' | 'grade' | 'section'> | string;
  subjectId: Pick<Subject, '_id' | 'name' | 'code'> | string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'> | string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  letterGrade: string;
  remarks: string;
  workflowStatus: ExamWorkflowStatus;
  submittedAt?: string | null;
  approvedAt?: string | null;
  publishedAt?: string | null;
}

export interface ReportCardRecord {
  _id: string;
  schoolId: string;
  examId: Pick<ExamRecord, '_id' | 'name' | 'term' | 'examDate'> | string;
  academicYearId: { _id: string; label: string } | string;
  classSectionId: Pick<ClassSection, '_id' | 'grade' | 'section'> | string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'> | string;
  subjects: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    marksObtained: number;
    maxMarks: number;
    percentage: number;
    letterGrade: string;
    remarks: string;
  }>;
  totalMarksObtained: number;
  totalMaxMarks: number;
  overallPercentage: number;
  overallGrade: string;
  classRank: number;
  attendanceSummary: {
    totalRecords: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendanceRate: number;
  };
  workflowStatus: 'APPROVED' | 'PUBLISHED';
  principalRemarks: string;
  publishedAt?: string | null;
}

export interface FeeStructureRecord {
  _id: string;
  schoolId: string;
  academicYearId: string;
  classSectionId?: Pick<ClassSection, '_id' | 'grade' | 'section'> | null;
  name: string;
  category: 'TUITION' | 'EXAM' | 'LAB' | 'TRANSPORT' | 'OTHER';
  amount: number;
  frequency: 'ONE_TIME' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  dueDay: number;
  isActive: boolean;
}

export interface FeeCollectionOverviewResponse {
  summary: {
    totalBilled: number;
    totalCollected: number;
    totalOutstanding: number;
    collectionRate: number;
    pendingCount: number;
    overdueCount: number;
    totalPayments: number;
  };
  structures: FeeStructureRecord[];
  invoices: Array<{
    _id: string;
    studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'>;
    title: string;
    category: string;
    amount: number;
    dueDate: string;
    status: 'PENDING' | 'PAID' | 'OVERDUE';
    receiptNumber?: string | null;
    paymentReference?: string | null;
    paidAt?: string | null;
  }>;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amountPaise: number;
  amount: number;
  currency: string;
  keyId: string;
  invoiceId: string;
  paymentRecordId: string;
  receipt: string;
}

export interface ConversationRecord {
  _id: string;
  schoolId: string;
  teacherUserId: Pick<User, '_id' | 'fullName' | 'email' | 'role'> | string;
  teacherId: string;
  studentId: Pick<User, '_id' | 'fullName' | 'email' | 'classGrade'> | string;
  participantIds: Array<Pick<User, '_id' | 'fullName' | 'email' | 'role'>> | string[];
  subjectLabel: string;
  lastMessageAt: string;
  lastMessagePreview: string;
}

export interface ChatMessageRecord {
  _id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  moderationFlag: boolean;
  createdAt: string;
}
