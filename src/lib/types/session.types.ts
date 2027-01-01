import type { User } from './auth.types';

export interface Teacher {
  _id: string;
  fullName: string;
  email: string;
  specialization: string;
  experience: number;
  schoolId?: string | null;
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
  schoolId?: string | null;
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
  timezone?: string;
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
