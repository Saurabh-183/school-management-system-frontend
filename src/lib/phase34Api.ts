import { getStoredToken } from './api';
import type {
  AssignmentRecord,
  ChatMessageRecord,
  ConversationRecord,
  ExamRecord,
  ExamResultRecord,
  FeeCollectionOverviewResponse,
  FeeStructureRecord,
  RazorpayOrderResponse,
  ReportCardRecord,
  SubmissionRecord,
} from './types/phase34.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Array<{ field: string; message: string }>;
}

async function p34Request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const payload = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !payload.success) {
    const fieldMsg = payload.errors?.[0]?.message;
    throw new Error(fieldMsg ? `${payload.message}: ${fieldMsg}` : payload.message || 'API error');
  }
  return payload.data;
}

async function downloadPdf(path: string, filename: string): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`Failed to download ${filename} (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export const phase34Api = {
  // Coursework
  listAssignments: (classSectionId?: string) => {
    const qs = classSectionId ? `?classSectionId=${encodeURIComponent(classSectionId)}` : '';
    return p34Request<AssignmentRecord[]>(`/assignments${qs}`);
  },
  createAssignment: (payload: {
    classSectionId: string;
    subjectId: string;
    title: string;
    description?: string;
    dueDate: string;
    maxMarks?: number;
  }) =>
    p34Request<AssignmentRecord>('/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitAssignment: (
    assignmentId: string,
    payload: {
      objectKey: string;
      fileName: string;
      mimeType: string;
      fileSizeBytes: number;
      notes?: string;
    }
  ) =>
    p34Request<SubmissionRecord>(`/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listSubmissions: (assignmentId: string) =>
    p34Request<SubmissionRecord[]>(`/assignments/${assignmentId}/submissions`),
  gradeSubmission: (submissionId: string, payload: { marksAwarded: number; feedback?: string }) =>
    p34Request<SubmissionRecord>(`/submissions/${submissionId}/grade`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  presignUpload: (payload: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    folder?: 'notes' | 'videos' | 'documents' | 'avatars' | 'school-logos' | 'assignments';
  }) =>
    p34Request<{ uploadUrl: string; key: string }>('/uploads/presign', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Exams & Report Cards
  listExams: () => p34Request<ExamRecord[]>('/exams'),
  createExam: (payload: { classSectionId: string; name: string; term?: string; examDate: string }) =>
    p34Request<ExamRecord>('/exams', { method: 'POST', body: JSON.stringify(payload) }),
  listExamResults: (examId?: string, workflowStatus?: string) => {
    const params = new URLSearchParams();
    if (examId) params.set('examId', examId);
    if (workflowStatus) params.set('workflowStatus', workflowStatus);
    const qs = params.toString();
    return p34Request<ExamResultRecord[]>(`/exams/results${qs ? `?${qs}` : ''}`);
  },
  bulkSaveMarks: (
    examId: string,
    payload: {
      subjectId: string;
      maxMarks: number;
      records: Array<{ studentId: string; marksObtained: number; remarks?: string }>;
    }
  ) =>
    p34Request<ExamResultRecord[]>(`/exams/${examId}/marks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitMarks: (examId: string, subjectId: string) =>
    p34Request<{ submittedCount: number }>(`/exams/${examId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ subjectId }),
    }),
  reviewExamWorkflow: (
    examId: string,
    payload: { action: 'APPROVE' | 'PUBLISH' | 'RETURN_DRAFT'; subjectId?: string; principalRemarks?: string }
  ) =>
    p34Request<{ action: string; updatedCount: number; reportCards: ReportCardRecord[] }>(
      `/exams/${examId}/workflow`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),
  listReportCards: (studentId?: string) => {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
    return p34Request<ReportCardRecord[]>(`/report-cards${qs}`);
  },
  downloadReportCardPdf: (reportCardId: string) =>
    downloadPdf(`/report-cards/${reportCardId}/pdf`, `report-card-${reportCardId}.pdf`),

  // Fees & Razorpay Payments
  listFeeStructures: () => p34Request<FeeStructureRecord[]>('/fees/structures'),
  getFeeCollectionOverview: () => p34Request<FeeCollectionOverviewResponse>('/fees/collection-overview'),
  createRazorpayOrder: (invoiceId: string) =>
    p34Request<RazorpayOrderResponse>('/payments/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ invoiceId }),
    }),
  verifyRazorpayPayment: (payload: {
    invoiceId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) =>
    p34Request<{ idempotentReplay: boolean; invoice: { _id: string; status: string } }>(
      '/payments/razorpay/verify',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  downloadFeeReceiptPdf: (invoiceId: string) =>
    downloadPdf(`/fees/${invoiceId}/receipt`, `fee-receipt-${invoiceId}.pdf`),

  // Moderated Messaging
  listConversations: () => p34Request<ConversationRecord[]>('/conversations'),
  startConversation: (payload: {
    teacherId?: string;
    studentId: string;
    subjectLabel?: string;
    initialMessage?: string;
  }) =>
    p34Request<ConversationRecord>('/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listMessages: (conversationId: string) =>
    p34Request<ChatMessageRecord[]>(`/conversations/${conversationId}/messages`),
  sendMessage: (conversationId: string, body: string) =>
    p34Request<ChatMessageRecord>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
};
