import { getStoredToken } from './api';
import type { AttendanceRecord } from './types/academic.types';
import type {
  BulkAttendancePayload,
  CreateLeavePayload,
  CreateTimetableSlotPayload,
  DecoupledResourceRecord,
  LeaveRequestRecord,
  ReviewLeavePayload,
  SchoolDailyAttendanceResponse,
  StudentAttendanceSummaryResponse,
  TimetableSlotRecord,
} from './types/operations.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Array<{ field: string; message: string }>;
}

async function opsRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !payload.success) {
    const fieldMsg = payload.errors?.[0]?.message;
    throw new Error(fieldMsg ? `${payload.message}: ${fieldMsg}` : payload.message || 'Operations API error');
  }
  return payload.data;
}

export const operationsApi = {
  // Timetable
  listTimetable: (filters?: { classSectionId?: string; teacherId?: string; dayOfWeek?: string }) => {
    const params = new URLSearchParams();
    if (filters?.classSectionId) params.set('classSectionId', filters.classSectionId);
    if (filters?.teacherId) params.set('teacherId', filters.teacherId);
    if (filters?.dayOfWeek) params.set('dayOfWeek', filters.dayOfWeek);
    const qs = params.toString();
    return opsRequest<TimetableSlotRecord[]>(`/timetable${qs ? `?${qs}` : ''}`);
  },
  createTimetableSlot: (payload: CreateTimetableSlotPayload) =>
    opsRequest<TimetableSlotRecord>('/timetable', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTimetableSlot: (id: string, payload: Partial<CreateTimetableSlotPayload>) =>
    opsRequest<TimetableSlotRecord>(`/timetable/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteTimetableSlot: (id: string) =>
    opsRequest<{ deletedId: string }>(`/timetable/${id}`, {
      method: 'DELETE',
    }),

  // Attendance
  markBulkAttendance: (payload: BulkAttendancePayload) =>
    opsRequest<AttendanceRecord[]>('/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStudentAttendanceSummary: (studentId: string) =>
    opsRequest<StudentAttendanceSummaryResponse>(`/attendance/student/${studentId}/summary`),
  getSchoolDailyAttendance: (days = 14) =>
    opsRequest<SchoolDailyAttendanceResponse>(`/attendance/school-daily?days=${days}`),

  // Leave Requests
  listLeaves: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return opsRequest<LeaveRequestRecord[]>(`/leaves${qs}`);
  },
  submitLeave: (payload: CreateLeavePayload) =>
    opsRequest<LeaveRequestRecord>('/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reviewLeave: (id: string, payload: ReviewLeavePayload) =>
    opsRequest<LeaveRequestRecord>(`/leaves/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Decoupled Resources
  listResources: (filters?: { classSectionId?: string; subjectId?: string; sessionId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.classSectionId) params.set('classSectionId', filters.classSectionId);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    if (filters?.sessionId) params.set('sessionId', filters.sessionId);
    const qs = params.toString();
    return opsRequest<DecoupledResourceRecord[]>(`/resources${qs ? `?${qs}` : ''}`);
  },
};
