import type {
  AssignedMcqTest,
  McqQuestion,
  QuestionIssueReport,
  TestAttemptResult,
} from '../types/portal';

const ATTEMPTS_KEY = 'classturn_mcq_attempts_v1';
const BOOKMARKS_KEY = 'classturn_mcq_bookmarks_v1';
const CUSTOM_QUESTIONS_KEY = 'classturn_mcq_custom_questions_v1';
const ISSUE_REPORTS_KEY = 'classturn_mcq_issue_reports_v1';
const ASSIGNED_TESTS_KEY = 'classturn_mcq_assigned_tests_v1';
const SYNC_CHANNEL_NAME = 'classturn_mcq_sync_v1';

export type McqSyncEventKind = 'attempts' | 'assignments' | 'issues' | 'auth';

export function broadcastMcqSync(kind: McqSyncEventKind): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    ch.postMessage({ kind, ts: Date.now() });
    ch.close();
  } catch {
    // ignore BroadcastChannel restrictions
  }
}

export function subscribeMcqSync(onEvent: (kind: McqSyncEventKind) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.onmessage = (ev) => {
        const kind = ev.data?.kind as McqSyncEventKind | undefined;
        if (kind) onEvent(kind);
      };
    } catch {
      ch = null;
    }
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === ATTEMPTS_KEY) onEvent('attempts');
    else if (e.key === ASSIGNED_TESTS_KEY) onEvent('assignments');
    else if (e.key === ISSUE_REPORTS_KEY) onEvent('issues');
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    ch?.close();
  };
}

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
  const next = [attempt, ...loadAttempts()].slice(0, 200);
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
    broadcastMcqSync('attempts');
  } catch {
    // Ignore quota errors gracefully
  }
  return next;
}

export function clearAttemptsForUser(studentId?: string): TestAttemptResult[] {
  const existing = loadAttempts();
  const next = studentId
    ? existing.filter((a) => a.studentId !== studentId)
    : existing.filter((a) => Boolean(a.studentId));
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
    broadcastMcqSync('attempts');
  } catch {
    // Ignore storage errors
  }
  return next;
}

function bookmarkKeyForUser(userKey?: string): string {
  return userKey ? `${BOOKMARKS_KEY}:${userKey}` : BOOKMARKS_KEY;
}

export function loadBookmarks(userKey?: string): string[] {
  try {
    const raw = window.localStorage.getItem(bookmarkKeyForUser(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(ids: string[], userKey?: string): void {
  try {
    window.localStorage.setItem(bookmarkKeyForUser(userKey), JSON.stringify(ids));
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
  const next = [report, ...loadIssueReports()].slice(0, 150);
  try {
    window.localStorage.setItem(ISSUE_REPORTS_KEY, JSON.stringify(next));
    broadcastMcqSync('issues');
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
    broadcastMcqSync('issues');
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadAssignedTests(): AssignedMcqTest[] {
  try {
    const raw = window.localStorage.getItem(ASSIGNED_TESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAssignedTest(test: AssignedMcqTest): AssignedMcqTest[] {
  const next = [test, ...loadAssignedTests()].slice(0, 100);
  try {
    window.localStorage.setItem(ASSIGNED_TESTS_KEY, JSON.stringify(next));
    broadcastMcqSync('assignments');
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteAssignedTest(testId: string): AssignedMcqTest[] {
  const next = loadAssignedTests().filter((t) => t.id !== testId);
  try {
    window.localStorage.setItem(ASSIGNED_TESTS_KEY, JSON.stringify(next));
    broadcastMcqSync('assignments');
  } catch {
    // Ignore storage errors
  }
  return next;
}
