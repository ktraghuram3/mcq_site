import type {
  BloomsTierStat,
  ErpIntegrationConfig,
  ErpStudentContext,
  TestAttemptResult,
} from '../types/portal';
import { escapeCsvCell } from './examEngine';

export const DEFAULT_ERP_STUDENT: ErpStudentContext = {
  studentId: 'CT-STU-2026-1042',
  studentName: 'Aarav Sharma',
  rollNumber: '26JEE1042',
  batchCode: 'JEE-2026-A1',
  department: 'Science & Competitive Prep',
  mentorName: 'Dr. R. Subramanian',
  institutionCode: 'CLASSTURN-HYD-01',
};

export const DEFAULT_ERP_CONFIG: ErpIntegrationConfig = {
  erpBaseUrl: 'https://erp.classturn.com',
  webhookUrl: 'https://erp.classturn.com/api/v1/mcq-results',
  apiKey: '',
  autoSyncOnSubmit: true,
  postMessageEnabled: true,
};

export interface ErpAttemptSyncPayload {
  schemaVersion: 'classturn-erp-attempt-v1';
  eventType: 'mcq.attempt.completed';
  dispatchedAt: string;
  institutionCode: string;
  student: {
    studentId: string;
    studentName: string;
    rollNumber: string;
    batchCode: string;
    department: string;
    mentorName: string;
  };
  assessment: {
    attemptId: string;
    examId: string;
    examName: string;
    categoryId: string;
    categoryName: string;
    branch: string;
    mode: string;
    completedAt: string;
    durationSeconds: number;
    score: number;
    maxScore: number;
    percentage: number;
    accuracy: number;
    correct: number;
    wrong: number;
    unattempted: number;
  };
  bloomsCognitiveBreakdown: BloomsTierStat[];
  subjectBreakdown: TestAttemptResult['subjectBreakdown'];
  mentorAlertLevel: 'On Track' | 'Review Recommended' | 'Mentor Intervention Needed';
}

export function getMentorAlertLevel(
  accuracy: number,
  percentage: number
): ErpAttemptSyncPayload['mentorAlertLevel'] {
  if (accuracy >= 75 && percentage >= 60) return 'On Track';
  if (accuracy >= 50) return 'Review Recommended';
  return 'Mentor Intervention Needed';
}

export function parseErpContextFromUrl(
  search: string,
  fallbackStudent: ErpStudentContext = DEFAULT_ERP_STUDENT,
  fallbackConfig: ErpIntegrationConfig = DEFAULT_ERP_CONFIG
): {
  student: ErpStudentContext;
  config: ErpIntegrationConfig;
  linkedFromErpParams: boolean;
} {
  const params = new URLSearchParams(search);
  const erpStudentId = params.get('erp_student_id')?.trim();
  const erpName = params.get('erp_name')?.trim();
  const erpRoll = params.get('erp_roll')?.trim();
  const erpBatch = params.get('erp_batch')?.trim();
  const erpDept = params.get('erp_dept')?.trim();
  const erpMentor = params.get('erp_mentor')?.trim();
  const erpOrg = params.get('erp_org')?.trim();
  const erpWebhook = params.get('erp_webhook')?.trim();
  const erpBase = params.get('erp_base_url')?.trim();

  const linkedFromErpParams = Boolean(
    erpStudentId || erpRoll || erpBatch || erpWebhook || erpOrg
  );

  return {
    linkedFromErpParams,
    student: {
      studentId: erpStudentId || fallbackStudent.studentId,
      studentName: erpName || fallbackStudent.studentName,
      rollNumber: erpRoll || fallbackStudent.rollNumber,
      batchCode: erpBatch || fallbackStudent.batchCode,
      department: erpDept || fallbackStudent.department,
      mentorName: erpMentor || fallbackStudent.mentorName,
      institutionCode: erpOrg || fallbackStudent.institutionCode,
    },
    config: {
      ...fallbackConfig,
      erpBaseUrl: erpBase || fallbackConfig.erpBaseUrl,
      webhookUrl: erpWebhook || fallbackConfig.webhookUrl,
    },
  };
}

export function buildErpDeepLinkUrl(
  portalOrigin: string,
  student: ErpStudentContext,
  webhookUrl?: string
): string {
  const params = new URLSearchParams();
  params.set('erp_student_id', student.studentId);
  params.set('erp_name', student.studentName);
  params.set('erp_roll', student.rollNumber);
  params.set('erp_batch', student.batchCode);
  params.set('erp_org', student.institutionCode);
  params.set('erp_mentor', student.mentorName);
  if (webhookUrl && webhookUrl.trim()) {
    params.set('erp_webhook', webhookUrl.trim());
  }
  const cleanOrigin = portalOrigin.replace(/\/+$/, '');
  return `${cleanOrigin}/?${params.toString()}`;
}

export function buildErpAttemptPayload(
  attempt: TestAttemptResult,
  student: ErpStudentContext,
  bloomsBreakdown?: BloomsTierStat[]
): ErpAttemptSyncPayload {
  return {
    schemaVersion: 'classturn-erp-attempt-v1',
    eventType: 'mcq.attempt.completed',
    dispatchedAt: new Date().toISOString(),
    institutionCode: student.institutionCode,
    student: {
      studentId: student.studentId,
      studentName: student.studentName,
      rollNumber: student.rollNumber,
      batchCode: student.batchCode,
      department: student.department,
      mentorName: student.mentorName,
    },
    assessment: {
      attemptId: attempt.id,
      examId: attempt.examId,
      examName: attempt.examName,
      categoryId: attempt.categoryId,
      categoryName: attempt.categoryName,
      branch: attempt.branch,
      mode: attempt.mode,
      completedAt: attempt.completedAt,
      durationSeconds: attempt.durationSeconds,
      score: attempt.score,
      maxScore: attempt.maxScore,
      percentage: attempt.percentage,
      accuracy: attempt.accuracy,
      correct: attempt.correct,
      wrong: attempt.wrong,
      unattempted: attempt.unattempted,
    },
    bloomsCognitiveBreakdown: bloomsBreakdown ?? attempt.bloomsBreakdown ?? [],
    subjectBreakdown: attempt.subjectBreakdown,
    mentorAlertLevel: getMentorAlertLevel(attempt.accuracy, attempt.percentage),
  };
}

export function serializeErpGradebookCsv(
  student: ErpStudentContext,
  attempts: TestAttemptResult[]
): string {
  const headers = [
    'Institution_Code',
    'Student_ID',
    'Roll_Number',
    'Student_Name',
    'Batch_Code',
    'Mentor',
    'Attempt_ID',
    'Exam_Paper',
    'Category',
    'Mode',
    'Score',
    'Max_Score',
    'Percentage',
    'Accuracy_Pct',
    'Correct',
    'Wrong',
    'Unattempted',
    'Duration_Sec',
    'Mentor_Status',
    'Completed_At',
  ];

  const rows = attempts.map((att) =>
    [
      student.institutionCode,
      att.studentId ?? student.studentId,
      student.rollNumber,
      student.studentName,
      att.batchCode ?? student.batchCode,
      student.mentorName,
      att.id,
      att.examName,
      att.categoryName,
      att.mode,
      String(att.score),
      String(att.maxScore),
      `${att.percentage}%`,
      `${att.accuracy}%`,
      String(att.correct),
      String(att.wrong),
      String(att.unattempted),
      String(att.durationSeconds),
      getMentorAlertLevel(att.accuracy, att.percentage),
      att.completedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function dispatchErpParentFrameEvent(payload: ErpAttemptSyncPayload): boolean {
  try {
    if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'classturn:mcq-attempt-completed',
          source: 'classturn-mcq-portal',
          payload,
        },
        '*'
      );
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function postAttemptToErpWebhook(
  webhookUrl: string,
  apiKey: string,
  payload: ErpAttemptSyncPayload
): Promise<{ ok: boolean; statusText: string }> {
  const trimmed = webhookUrl.trim();
  if (!trimmed || (!trimmed.startsWith('https://') && !trimmed.startsWith('http://'))) {
    return { ok: false, statusText: 'Valid HTTP(S) ERP webhook URL required.' };
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-ClassTurn-Schema': payload.schemaVersion,
    };
    if (apiKey.trim()) {
      headers.Authorization = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch(trimmed, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return {
        ok: false,
        statusText: `ERP endpoint returned HTTP ${res.status}. Queued locally for retry or CSV export.`,
      };
    }

    return { ok: true, statusText: `Synced to ClassTurn ERP (HTTP ${res.status}).` };
  } catch {
    return {
      ok: false,
      statusText:
        'ERP endpoint unreachable from browser (CORS/offline). Attempt queued locally for ERP CSV/JSON export or parent-frame sync.',
    };
  }
}
