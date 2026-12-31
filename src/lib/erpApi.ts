import { getStoredToken } from './api';
import { User } from './types';
import {
  AnnouncementRecord,
  AssignPrincipalPayload,
  AttendanceRecord,
  AttendanceResponse,
  Classroom,
  CreateAnnouncementPayload,
  CreateClassroomPayload,
  CreateFeeInvoicePayload,
  CreateParentPayload,
  CreateSchoolPayload,
  CreateSubjectPayload,
  FeeInvoiceRecord,
  FeeStatus,
  GradeRecord,
  GradesResponse,
  FeeInvoicesResponse,
  MarkAttendancePayload,
  ParentOverviewResponse,
  PrincipalOverviewResponse,
  RecordGradePayload,
  School,
  Subject,
} from './erpTypes';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseErpResponse<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as { message?: string; data?: T } | null;
  if (!res.ok || !json) {
    throw new Error(json?.message || `Request failed with status ${res.status}`);
  }
  return json.data as T;
}

export const erpApi = {
  // Schools & Principals
  async listSchools(): Promise<School[]> {
    const res = await fetch(`${API_BASE_URL}/schools`, { headers: getAuthHeaders(), cache: 'no-store' });
    return parseErpResponse<School[]>(res);
  },

  async createSchool(payload: CreateSchoolPayload): Promise<School> {
    const res = await fetch(`${API_BASE_URL}/schools`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<School>(res);
  },

  async assignPrincipal(payload: AssignPrincipalPayload): Promise<{ school: School; principal: User }> {
    const res = await fetch(`${API_BASE_URL}/schools/assign-principal`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<{ school: School; principal: User }>(res);
  },

  // Principal & Parent Overviews
  async getPrincipalOverview(schoolId?: string): Promise<PrincipalOverviewResponse> {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
    const res = await fetch(`${API_BASE_URL}/principal/overview${query}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<PrincipalOverviewResponse>(res);
  },

  async getParentOverview(): Promise<ParentOverviewResponse> {
    const res = await fetch(`${API_BASE_URL}/parents/overview`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<ParentOverviewResponse>(res);
  },

  async createParent(payload: CreateParentPayload): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/parents`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<User>(res);
  },

  async linkParentStudents(parentId: string, studentIds: string[]): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/parents/link-students`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ parentId, studentIds }),
    });
    return parseErpResponse<User>(res);
  },

  // Classrooms & Subjects
  async listClassrooms(schoolId?: string): Promise<Classroom[]> {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
    const res = await fetch(`${API_BASE_URL}/academics/classrooms${query}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<Classroom[]>(res);
  },

  async createClassroom(payload: CreateClassroomPayload): Promise<Classroom> {
    const res = await fetch(`${API_BASE_URL}/academics/classrooms`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<Classroom>(res);
  },

  async listSubjects(schoolId?: string): Promise<Subject[]> {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
    const res = await fetch(`${API_BASE_URL}/academics/subjects${query}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<Subject[]>(res);
  },

  async createSubject(payload: CreateSubjectPayload): Promise<Subject> {
    const res = await fetch(`${API_BASE_URL}/academics/subjects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<Subject>(res);
  },

  // Attendance
  async markAttendance(payload: MarkAttendancePayload): Promise<AttendanceRecord[]> {
    const res = await fetch(`${API_BASE_URL}/attendance`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<AttendanceRecord[]>(res);
  },

  async getAttendance(filters?: {
    schoolId?: string;
    studentId?: string;
    classroomId?: string;
    date?: string;
  }): Promise<AttendanceResponse> {
    const params = new URLSearchParams();
    if (filters?.schoolId) params.set('schoolId', filters.schoolId);
    if (filters?.studentId) params.set('studentId', filters.studentId);
    if (filters?.classroomId) params.set('classroomId', filters.classroomId);
    if (filters?.date) params.set('date', filters.date);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/attendance${qs}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<AttendanceResponse>(res);
  },

  // Grades
  async recordGrade(payload: RecordGradePayload): Promise<GradeRecord> {
    const res = await fetch(`${API_BASE_URL}/grades`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<GradeRecord>(res);
  },

  async getGrades(filters?: {
    schoolId?: string;
    studentId?: string;
    subjectId?: string;
  }): Promise<GradesResponse> {
    const params = new URLSearchParams();
    if (filters?.schoolId) params.set('schoolId', filters.schoolId);
    if (filters?.studentId) params.set('studentId', filters.studentId);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/grades${qs}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<GradesResponse>(res);
  },

  // Fees
  async createFeeInvoice(payload: CreateFeeInvoicePayload): Promise<FeeInvoiceRecord> {
    const res = await fetch(`${API_BASE_URL}/fees`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<FeeInvoiceRecord>(res);
  },

  async listFeeInvoices(filters?: { schoolId?: string; studentId?: string }): Promise<FeeInvoicesResponse> {
    const params = new URLSearchParams();
    if (filters?.schoolId) params.set('schoolId', filters.schoolId);
    if (filters?.studentId) params.set('studentId', filters.studentId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/fees${qs}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<FeeInvoicesResponse>(res);
  },

  async updateFeePayment(
    invoiceId: string,
    payload: { status: FeeStatus; paymentReference?: string | null }
  ): Promise<FeeInvoiceRecord> {
    const res = await fetch(`${API_BASE_URL}/fees/${invoiceId}/payment`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<FeeInvoiceRecord>(res);
  },

  // Announcements
  async createAnnouncement(payload: CreateAnnouncementPayload): Promise<AnnouncementRecord> {
    const res = await fetch(`${API_BASE_URL}/announcements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return parseErpResponse<AnnouncementRecord>(res);
  },

  async listAnnouncements(schoolId?: string): Promise<AnnouncementRecord[]> {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
    const res = await fetch(`${API_BASE_URL}/announcements${query}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    return parseErpResponse<AnnouncementRecord[]>(res);
  },
};
