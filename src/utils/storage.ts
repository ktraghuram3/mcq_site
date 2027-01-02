import type {
  McqQuestion,
  QuestionIssueReport,
  TestAttemptResult,
} from '../types/portal';

const ATTEMPTS_KEY = 'classturn_mcq_attempts_v1';
const BOOKMARKS_KEY = 'classturn_mcq_bookmarks_v1';
const CUSTOM_QUESTIONS_KEY = 'classturn_mcq_custom_questions_v1';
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
