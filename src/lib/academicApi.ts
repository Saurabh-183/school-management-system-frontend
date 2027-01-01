import { getStoredToken } from './api';
import type {
  AcademicYear,
  ClassSection,
  CsvImportResult,
  EnrollmentRecord,
  Subject,
  SubjectAllocation,
} from './types/academic.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Array<{ field: string; message: string }>;
}

async function academicRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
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
    throw new Error(fieldMsg ? `${payload.message}: ${fieldMsg}` : payload.message || 'Academic API error');
  }
  return payload.data;
}

export const academicApi = {
  // Academic Years
  listAcademicYears: () => academicRequest<AcademicYear[]>('/academics/academic-years'),
  createAcademicYear: (payload: {
    label: string;
    startDate: string;
    endDate: string;
    isActive?: boolean;
  }) =>
    academicRequest<AcademicYear>('/academics/academic-years', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  activateAcademicYear: (id: string) =>
    academicRequest<AcademicYear>(`/academics/academic-years/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: true }),
    }),
  deleteAcademicYear: (id: string) =>
    academicRequest<{ deletedId: string }>(`/academics/academic-years/${id}`, {
      method: 'DELETE',
    }),

  // Class Sections
  listClassSections: (academicYearId?: string) => {
    const qs = academicYearId ? `?academicYearId=${encodeURIComponent(academicYearId)}` : '';
    return academicRequest<ClassSection[]>(`/academics/class-sections${qs}`);
  },
  createClassSection: (payload: {
    academicYearId: string;
    grade: string;
    section: string;
    classTeacherId?: string | null;
    room?: string;
    capacity?: number;
  }) =>
    academicRequest<ClassSection>('/academics/class-sections', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteClassSection: (id: string) =>
    academicRequest<{ deletedId: string }>(`/academics/class-sections/${id}`, {
      method: 'DELETE',
    }),

  // Subjects Catalog
  listSubjects: () => academicRequest<Subject[]>('/academics/subjects'),
  createSubject: (payload: {
    name: string;
    code: string;
    department?: string;
    credits?: number;
  }) =>
    academicRequest<Subject>('/academics/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteSubject: (id: string) =>
    academicRequest<{ deletedId: string }>(`/academics/subjects/${id}`, {
      method: 'DELETE',
    }),

  // Subject Allocations (Subject-Teacher Matrix)
  listSubjectAllocations: () => academicRequest<SubjectAllocation[]>('/academics/allocations'),
  createSubjectAllocation: (payload: {
    academicYearId?: string | null;
    classSectionId: string;
    subjectId: string;
    teacherId: string;
    weeklyPeriods?: number;
  }) =>
    academicRequest<SubjectAllocation>('/academics/allocations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteSubjectAllocation: (id: string) =>
    academicRequest<{ deletedId: string }>(`/academics/allocations/${id}`, {
      method: 'DELETE',
    }),

  // Enrollments
  listEnrollments: (classSectionId?: string) => {
    const qs = classSectionId ? `?classSectionId=${encodeURIComponent(classSectionId)}` : '';
    return academicRequest<EnrollmentRecord[]>(`/academics/enrollments${qs}`);
  },
  createEnrollment: (payload: {
    academicYearId: string;
    classSectionId: string;
    studentId: string;
    rollNo: string;
    admissionNo: string;
    parentIds?: string[];
  }) =>
    academicRequest<EnrollmentRecord>('/academics/enrollments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // CSV Student Import Wizard (Dry-run + Commit)
  importStudentsCsv: (payload: {
    csvText: string;
    dryRun: boolean;
    academicYearId?: string;
    classSectionId?: string;
    defaultPassword?: string;
  }) =>
    academicRequest<CsvImportResult>('/admin/import/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
