import type {
  ErpIntegrationConfig,
  ErpStudentContext,
  ErpSyncRecord,
  McqQuestion,
  QuestionIssueReport,
  TestAttemptResult,
} from '../types/portal';
import { DEFAULT_ERP_CONFIG, DEFAULT_ERP_STUDENT } from './erpBridge';

const ATTEMPTS_KEY = 'classturn_mcq_attempts_v1';
const BOOKMARKS_KEY = 'classturn_mcq_bookmarks_v1';
const CUSTOM_QUESTIONS_KEY = 'classturn_mcq_custom_questions_v1';
const ERP_STUDENT_KEY = 'classturn_erp_student_v1';
const ERP_CONFIG_KEY = 'classturn_erp_config_v1';
const ERP_SYNC_LOG_KEY = 'classturn_erp_sync_log_v1';
const ISSUE_REPORTS_KEY = 'classturn_mcq_issue_reports_v1';

export function loadAttempts(): TestAttemptResult[] {
  try {
    const raw = window.localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: TestAttemptResult): TestAttemptResult[] {
  const next = [attempt, ...loadAttempts()].slice(0, 50);
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
  return next;
}

export function clearAttempts(): void {
  try {
    window.localStorage.removeItem(ATTEMPTS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(ids: string[]): void {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomQuestions(): McqQuestion[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: McqQuestion[]): void {
  try {
    window.localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // Ignore storage errors
  }
}

export function loadErpStudentContext(): ErpStudentContext {
  try {
    const raw = window.localStorage.getItem(ERP_STUDENT_KEY);
    if (!raw) return DEFAULT_ERP_STUDENT;
    const parsed = JSON.parse(raw) as Partial<ErpStudentContext>;
    return { ...DEFAULT_ERP_STUDENT, ...parsed };
  } catch {
    return DEFAULT_ERP_STUDENT;
  }
}

export function saveErpStudentContext(ctx: ErpStudentContext): void {
  try {
    window.localStorage.setItem(ERP_STUDENT_KEY, JSON.stringify(ctx));
  } catch {
    // Ignore storage errors
  }
}

export function loadErpConfig(): ErpIntegrationConfig {
  try {
    const raw = window.localStorage.getItem(ERP_CONFIG_KEY);
    if (!raw) return DEFAULT_ERP_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ErpIntegrationConfig>;
    return { ...DEFAULT_ERP_CONFIG, ...parsed };
  } catch {
    return DEFAULT_ERP_CONFIG;
  }
}

export function saveErpConfig(cfg: ErpIntegrationConfig): void {
  try {
    window.localStorage.setItem(ERP_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors
  }
}

export function loadErpSyncLog(): ErpSyncRecord[] {
  try {
    const raw = window.localStorage.getItem(ERP_SYNC_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveErpSyncRecord(record: ErpSyncRecord): ErpSyncRecord[] {
  const next = [record, ...loadErpSyncLog()].slice(0, 40);
  try {
    window.localStorage.setItem(ERP_SYNC_LOG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadIssueReports(): QuestionIssueReport[] {
  try {
    const raw = window.localStorage.getItem(ISSUE_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveIssueReport(report: QuestionIssueReport): QuestionIssueReport[] {
  const next = [report, ...loadIssueReports()].slice(0, 100);
  try {
    window.localStorage.setItem(ISSUE_REPORTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function toggleIssueReportStatus(reportId: string): QuestionIssueReport[] {
  const next = loadIssueReports().map((r) =>
    r.id === reportId
      ? { ...r, status: r.status === 'Open' ? ('Resolved' as const) : ('Open' as const) }
      : r
  );
  try {
    window.localStorage.setItem(ISSUE_REPORTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
