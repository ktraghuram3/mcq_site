import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ExamCatalogView } from './components/ExamCatalogView';
import { TestRunnerView, type ActiveTestConfig } from './components/TestRunnerView';
import { ResultsView } from './components/ResultsView';
import { ProgressView } from './components/ProgressView';
import { ErpFacultyView } from './components/ErpFacultyView';
import { CustomQBankBuilderModal } from './components/CustomQBankBuilderModal';
import { BUILTIN_QUESTIONS, EXAM_CATEGORIES, EXAM_TRACKS } from './data/examsAndQuestions';
import { EXTRA_BATCH_QUESTIONS } from './data/uniformMcqBatchesExtra';
import { WAVE2_ALL_QUESTIONS, WAVE2_UNIFORM_BATCH_DEFS } from './data/uniformMcqBatchesWave2';
import { VISUAL_RICH_QUESTIONS, VISUAL_SPOTLIGHT_TRACK } from './data/visualRichMcqs';
import { ADVANCED_FORMAT_QUESTIONS, ADVANCED_FORMATS_TRACK } from './data/advancedFormatMcqs';
import { BRANCH_EXPANSION_QUESTIONS } from './data/branchExpansionMcqs';
import { OPEN_MCQ_SOURCES } from './data/openSources';
import type {
  ErpIntegrationConfig,
  ErpStudentContext,
  ErpSyncRecord,
  ExamCategory,
  ExamCategoryId,
  ExamTrack,
  McqQuestion,
  PortalTab,
  QuestionIssueReport,
  QuestionResponse,
  TestAttemptResult,
  TestMode,
  UniformMcqBatchPayload,
} from './types/portal';
import { evaluateTestAttempt } from './utils/examEngine';
import {
  enrichMcqQuestion,
  getQuestionPyqInfo,
  hasQuestionVisualMedia,
} from './utils/bloomsTaxonomy';
import {
  buildErpAttemptPayload,
  dispatchErpParentFrameEvent,
  parseErpContextFromUrl,
  postAttemptToErpWebhook,
} from './utils/erpBridge';
import { buildAllUniformExamBatches, fromUniformMcqRecord } from './utils/uniformBatch';
import {
  loadClassturnPreparedBank,
  questionMatchesTrack,
  type BankBookSummary,
  type ClassturnBankIndex,
} from './utils/classturnBankLoader';
import {
  clearGoogleAccessToken,
  initGoogleAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
} from './utils/googleAuth';
import {
  clearAttempts,
  loadAttempts,
  loadBookmarks,
  loadCustomQuestions,
  loadErpConfig,
  loadErpStudentContext,
  loadErpSyncLog,
  loadIssueReports,
  saveAttempt,
  saveBookmarks,
  saveCustomQuestions,
  saveErpConfig,
  saveErpStudentContext,
  saveErpSyncRecord,
  saveIssueReport,
  toggleIssueReportStatus,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<PortalTab>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'catalog';
    if (params.get('view') === 'erp') return 'erp';
    return 'home';
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState<ExamCategoryId | null>(null);
  const [attempts, setAttempts] = useState<TestAttemptResult[]>(() => loadAttempts());
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => loadBookmarks());
  const [customQuestions, setCustomQuestions] = useState<McqQuestion[]>(() =>
    loadCustomQuestions()
  );

  // ClassTurn ERP student binding & integration config (auto-reads URL params if launched from ERP)
  const initialErp = useMemo(
    () =>
      parseErpContextFromUrl(
        window.location.search,
        loadErpStudentContext(),
        loadErpConfig()
      ),
    []
  );
  const [erpStudent, setErpStudent] = useState<ErpStudentContext>(initialErp.student);
  const [erpConfig, setErpConfig] = useState<ErpIntegrationConfig>(initialErp.config);
  const [erpSyncLog, setErpSyncLog] = useState<ErpSyncRecord[]>(() => loadErpSyncLog());
  const [issueReports, setIssueReports] = useState<QuestionIssueReport[]>(() =>
    loadIssueReports()
  );
  const [qbankBuilderOpen, setQbankBuilderOpen] = useState(false);

  useEffect(() => {
    if (initialErp.linkedFromErpParams) {
      saveErpStudentContext(initialErp.student);
      saveErpConfig(initialErp.config);
    }
  }, [initialErp]);

  // Internal Admin Google Drive Auth state (strictly in-memory token)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [rememberedEmail, setRememberedEmail] = useState<string | null>(null);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [liveBatches, setLiveBatches] = useState<UniformMcqBatchPayload[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const t = localStorage.getItem('ct_theme') || localStorage.getItem('classturn_theme');
      return t === 'dark';
    } catch {
      return false;
    }
  });
  const [preparedBankIndex, setPreparedBankIndex] = useState<ClassturnBankIndex | null>(null);
  const [preparedQuestions, setPreparedQuestions] = useState<McqQuestion[]>([]);
  const [preparedTracks, setPreparedTracks] = useState<ExamTrack[]>([]);

  useEffect(() => {
    document.body.classList.toggle('ct-theme-dark', darkMode);
    try {
      localStorage.setItem('ct_theme', darkMode ? 'dark' : 'light');
      localStorage.setItem('classturn_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    let cancelled = false;
    loadClassturnPreparedBank().then((loaded) => {
      if (cancelled) return;
      if (loaded.index) setPreparedBankIndex(loaded.index);
      if (loaded.questions.length > 0) setPreparedQuestions(loaded.questions);
      if (loaded.tracks.length > 0) setPreparedTracks(loaded.tracks);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [activeTest, setActiveTest] = useState<ActiveTestConfig | null>(null);
  const [activeResult, setActiveResult] = useState<TestAttemptResult | null>(null);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, token) => {
        setDriveUser(signedInUser);
        setDriveToken(token);
        setRememberedEmail(null);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      (previousEmail) => {
        setDriveUser(null);
        setDriveToken(null);
        setRememberedEmail(previousEmail);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const res = await signInWithGoogleDrive();
      setDriveUser(res.user);
      setDriveToken(res.accessToken);
      setRememberedEmail(null);
      setNeedsAuth(false);
    } catch (err) {
      console.error('Google Drive sign-in failed:', err);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthNotice(
          'Your browser blocked the Google sign-in popup. Please allow pop-ups and click Sign in with Google again.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthNotice('Sign-in popup was closed before completing Google Drive authorization.');
      } else if (err instanceof Error && err.message) {
        setAuthNotice(`Google Drive sign-in error: ${err.message}`);
      } else {
        setAuthNotice('Sign-in could not be completed. Please allow pop-ups and try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveToken(null);
    setRememberedEmail(null);
    setNeedsAuth(true);
  }, []);

  const handleDriveAuthExpired = useCallback((message: string) => {
    clearGoogleAccessToken();
    setDriveToken(null);
    setNeedsAuth(true);
    setAuthNotice(message);
  }, []);

  const coreBankQuestions = useMemo(
    () => [
      ...VISUAL_RICH_QUESTIONS,
      ...BRANCH_EXPANSION_QUESTIONS,
      ...BUILTIN_QUESTIONS,
      ...EXTRA_BATCH_QUESTIONS,
    ],
    []
  );

  const allQuestions = useMemo(() => {
    const seen = new Set<string>();
    const combined: McqQuestion[] = [];
    for (const q of [
      ...preparedQuestions,
      ...ADVANCED_FORMAT_QUESTIONS,
      ...VISUAL_RICH_QUESTIONS,
      ...BRANCH_EXPANSION_QUESTIONS,
      ...BUILTIN_QUESTIONS,
      ...EXTRA_BATCH_QUESTIONS,
      ...WAVE2_ALL_QUESTIONS,
      ...customQuestions,
    ]) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      combined.push(enrichMcqQuestion(q));
    }
    return combined;
  }, [preparedQuestions, customQuestions]);

  const visualQuestionsCount = useMemo(
    () => allQuestions.filter(hasQuestionVisualMedia).length,
    [allQuestions]
  );

  const pyqQuestionsCount = useMemo(
    () => allQuestions.filter((q) => getQuestionPyqInfo(q).askedPreviously).length,
    [allQuestions]
  );

  const uniformBatches = useMemo(
    () =>
      buildAllUniformExamBatches(
        EXAM_CATEGORIES,
        EXAM_TRACKS,
        coreBankQuestions,
        WAVE2_UNIFORM_BATCH_DEFS,
        liveBatches
      ),
    [coreBankQuestions, liveBatches]
  );

  const allTracks = useMemo(() => {
    const baseTracks = [...preparedTracks, ADVANCED_FORMATS_TRACK, VISUAL_SPOTLIGHT_TRACK, ...EXAM_TRACKS];
    if (customQuestions.length === 0) return baseTracks;
    const customTrack: ExamTrack = {
      id: 'imported-open-pack',
      categoryId: 'civil-services',
      name: 'Additional Practice Question Set',
      branch: 'Faculty Added Set',
      code: 'CT-FAC-01',
      description: 'Additional curated MCQs added by faculty and academic administrators.',
      durationMinutes: Math.max(5, Math.ceil(customQuestions.length * 1.5)),
      markingScheme: { correctMarks: 2, wrongPenalty: 0.5, label: '+2 / -0.50' },
      subjects: Array.from(new Set(customQuestions.map((q) => q.subject))),
    };
    return [customTrack, ...baseTracks];
  }, [preparedTracks, customQuestions]);

  const handleStartPreparedBook = useCallback(
    (book: BankBookSummary, mode: TestMode) => {
      const fullTrackId = `ct-bank-${book.subjectId}-full`;
      const qs = allQuestions.filter((q) => questionMatchesTrack(q, fullTrackId));
      if (qs.length === 0) return;
      setActiveResult(null);
      setActiveTest({
        examId: fullTrackId,
        examName: `${book.title} — Verified MCQ Bank`,
        categoryId: book.categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === book.categoryId)?.name ?? book.title,
        branch: book.branch,
        mode,
        durationMinutes: Math.max(15, Math.ceil(qs.length * 1.0)),
        markingScheme: book.markingScheme,
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleExportPreparedBook = useCallback(
    (book: BankBookSummary) => {
      const fullTrackId = `ct-bank-${book.subjectId}-full`;
      const qs = allQuestions.filter((q) => questionMatchesTrack(q, fullTrackId));
      if (qs.length === 0) return;
      const blob = new Blob(
        [
          JSON.stringify(
            {
              schemaVersion: preparedBankIndex?.schemaVersion ?? 'v3.1_CLASSTURN_SUPREME_PUBLIC',
              exportedAt: new Date().toISOString(),
              book,
              questions: qs,
            },
            null,
            2
          ),
        ],
        { type: 'application/json;charset=utf-8' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${book.subjectId}_verified_mcqs.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    [allQuestions, preparedBankIndex]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, selectedCategoryId]);

  const handleUpdateErpStudent = useCallback((next: ErpStudentContext) => {
    setErpStudent(next);
    saveErpStudentContext(next);
  }, []);

  const handleUpdateErpConfig = useCallback((next: ErpIntegrationConfig) => {
    setErpConfig(next);
    saveErpConfig(next);
  }, []);

  const syncAttemptWithErp = useCallback(
    async (attempt: TestAttemptResult): Promise<{ ok: boolean; statusText: string }> => {
      const payload = buildErpAttemptPayload(attempt, erpStudent, attempt.bloomsBreakdown);

      const postedToFrame = erpConfig.postMessageEnabled
        ? dispatchErpParentFrameEvent(payload)
        : false;

      if (erpConfig.webhookUrl.trim()) {
        const res = await postAttemptToErpWebhook(
          erpConfig.webhookUrl,
          erpConfig.apiKey,
          payload
        );
        const record: ErpSyncRecord = {
          id: `sync-${Date.now()}`,
          attemptId: attempt.id,
          examName: attempt.examName,
          studentId: erpStudent.studentId,
          rollNumber: erpStudent.rollNumber,
          score: attempt.score,
          maxScore: attempt.maxScore,
          accuracy: attempt.accuracy,
          syncedAt: new Date().toISOString(),
          status: res.ok
            ? 'Synced'
            : postedToFrame
            ? 'Dispatched (ERP Frame)'
            : 'Queued',
          target: erpConfig.webhookUrl,
          note: res.statusText,
        };
        setErpSyncLog(saveErpSyncRecord(record));
        return res;
      }

      const record: ErpSyncRecord = {
        id: `sync-${Date.now()}`,
        attemptId: attempt.id,
        examName: attempt.examName,
        studentId: erpStudent.studentId,
        rollNumber: erpStudent.rollNumber,
        score: attempt.score,
        maxScore: attempt.maxScore,
        accuracy: attempt.accuracy,
        syncedAt: new Date().toISOString(),
        status: postedToFrame ? 'Dispatched (ERP Frame)' : 'Queued',
        target: erpConfig.erpBaseUrl,
        note: postedToFrame
          ? 'Sent to parent ClassTurn ERP shell via postMessage.'
          : 'Queued locally for ClassTurn ERP CSV/JSON import.',
      };
      setErpSyncLog(saveErpSyncRecord(record));
      return { ok: true, statusText: record.note ?? 'Recorded for ClassTurn ERP sync.' };
    },
    [erpConfig, erpStudent]
  );

  const handleSyncLatestToErp = useCallback(async () => {
    if (attempts.length === 0) {
      return { ok: false, statusText: 'Complete at least one test before syncing to ClassTurn ERP.' };
    }
    return syncAttemptWithErp(attempts[0]);
  }, [attempts, syncAttemptWithErp]);

  const handleToggleBookmark = useCallback((questionId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleStartExamTrack = useCallback(
    (track: ExamTrack, mode: TestMode) => {
      const cat = EXAM_CATEGORIES.find((c) => c.id === track.categoryId);
      const qs =
        track.id === 'imported-open-pack'
          ? customQuestions.map(enrichMcqQuestion)
          : allQuestions.filter((q) => questionMatchesTrack(q, track.id));

      if (qs.length === 0) return;

      setActiveTest({
        examId: track.id,
        examName: track.name,
        categoryId: track.categoryId,
        categoryName: cat?.name ?? 'Indian Competitive Exam',
        branch: track.branch,
        mode,
        durationMinutes: track.durationMinutes,
        markingScheme: track.markingScheme,
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions, customQuestions]
  );

  const handleStartVisualPyqPractice = useCallback(() => {
    const visualQs = allQuestions.filter(hasQuestionVisualMedia);
    if (visualQs.length === 0) return;
    setActiveTest({
      examId: VISUAL_SPOTLIGHT_TRACK.id,
      examName: VISUAL_SPOTLIGHT_TRACK.name,
      categoryId: VISUAL_SPOTLIGHT_TRACK.categoryId,
      categoryName: 'Visual & PYQ Practice',
      branch: VISUAL_SPOTLIGHT_TRACK.branch,
      mode: 'practice',
      durationMinutes: VISUAL_SPOTLIGHT_TRACK.durationMinutes,
      markingScheme: VISUAL_SPOTLIGHT_TRACK.markingScheme,
      questions: visualQs,
    });
    setActiveTab('test');
  }, [allQuestions]);

  const handleStartMultiFormatTest = useCallback(
    (mode: TestMode = 'practice') => {
      const advQs = allQuestions.filter((q) => q.examId === ADVANCED_FORMATS_TRACK.id);
      if (advQs.length === 0) return;
      setActiveTest({
        examId: ADVANCED_FORMATS_TRACK.id,
        examName: ADVANCED_FORMATS_TRACK.name,
        categoryId: ADVANCED_FORMATS_TRACK.categoryId,
        categoryName: 'Multi-Format Pro CBT',
        branch: ADVANCED_FORMATS_TRACK.branch,
        mode,
        durationMinutes: ADVANCED_FORMATS_TRACK.durationMinutes,
        markingScheme: ADVANCED_FORMATS_TRACK.markingScheme,
        questions: advQs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleReportQuestionIssue = useCallback(
    (draft: Omit<QuestionIssueReport, 'id' | 'reportedAt' | 'status'>) => {
      const report: QuestionIssueReport = {
        ...draft,
        id: `rep-${Date.now()}`,
        reportedAt: new Date().toISOString(),
        status: 'Open',
      };
      setIssueReports(saveIssueReport(report));
    },
    []
  );

  const handleToggleIssueReportStatus = useCallback((reportId: string) => {
    setIssueReports(toggleIssueReportStatus(reportId));
  }, []);

  const handleStartCategoryPractice = useCallback(
    (category: ExamCategory, mode: TestMode) => {
      const qs = allQuestions.filter((q) => q.categoryId === category.id);
      if (qs.length === 0) return;
      const defaultTrack = EXAM_TRACKS.find((t) => t.categoryId === category.id);
      setActiveTest({
        examId: `stream-${category.id}`,
        examName: `${category.name} — Full Stream Mock`,
        categoryId: category.id,
        categoryName: category.name,
        branch: category.tagline,
        mode,
        durationMinutes: Math.max(15, Math.ceil(qs.length * 1.2)),
        markingScheme: defaultTrack?.markingScheme ?? {
          correctMarks: 2,
          wrongPenalty: 0.5,
          label: '+2 / -0.50',
        },
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleStartCustomFilteredTest = useCallback(
    (title: string, branchLabel: string, qs: McqQuestion[], mode: TestMode) => {
      if (qs.length === 0) return;
      setActiveTest({
        examId: `filtered-${Date.now()}`,
        examName: title,
        categoryId: qs[0].categoryId,
        categoryName: 'Filtered Academic Selection',
        branch: branchLabel,
        mode,
        durationMinutes: Math.max(10, Math.ceil(qs.length * 1.2)),
        markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
        questions: qs,
      });
      setActiveTab('test');
    },
    []
  );

  const handleLaunchBatchTest = useCallback((batch: UniformMcqBatchPayload) => {
    const qs = batch.questions.map(fromUniformMcqRecord).map(enrichMcqQuestion);
    if (qs.length === 0) return;
    setActiveTest({
      examId: batch.batchId,
      examName: batch.title,
      categoryId: batch.categoryId,
      categoryName: batch.categoryName,
      branch: batch.targetExams.slice(0, 3).join(' · '),
      mode: 'exam',
      durationMinutes: batch.durationMinutes,
      markingScheme: batch.markingScheme,
      questions: qs,
    });
    setActiveTab('test');
  }, []);

  const handleStartQuickMixedTest = useCallback(() => {
    if (activeTest && activeTab !== 'test') {
      setActiveTab('test');
      return;
    }
    // Include visual & diagram PYQs alongside cross-stream Indian exam questions
    const picked: McqQuestion[] = [];
    const seen = new Set<string>();
    for (const q of VISUAL_RICH_QUESTIONS.slice(0, 4)) {
      const enriched = enrichMcqQuestion(q);
      picked.push(enriched);
      seen.add(enriched.id);
    }
    for (const cat of EXAM_CATEGORIES) {
      const match = allQuestions.find((q) => q.categoryId === cat.id && !seen.has(q.id));
      if (match) {
        picked.push(match);
        seen.add(match.id);
      }
    }
    setActiveTest({
      examId: 'all-india-diagnostic',
      examName: 'All-India Diagnostic CBT (Visual, PYQ & Bloom’s)',
      categoryId: 'engineering',
      categoryName: 'All-India Diagnostic',
      branch: 'JEE · NEET · UPSC · GATE · SSC · Banking · CAT · CA',
      mode: 'exam',
      durationMinutes: 15,
      markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
      questions: picked,
    });
    setActiveTab('test');
  }, [activeTest, activeTab, allQuestions]);

  const handlePracticeMistakes = useCallback(
    (missedQuestionIds: string[]) => {
      const qs = missedQuestionIds
        .map((id) => allQuestions.find((q) => q.id === id))
        .filter((q): q is McqQuestion => Boolean(q));
      if (qs.length === 0) return;
      setActiveTest({
        examId: 'remedial-mistakes',
        examName: 'Targeted Mistake Revision Practice',
        categoryId: qs[0].categoryId,
        categoryName: 'Mistake Revision',
        branch: 'Previously Missed Questions',
        mode: 'practice',
        durationMinutes: Math.max(5, Math.ceil(qs.length * 1.5)),
        markingScheme: { correctMarks: 2, wrongPenalty: 0, label: '+2 / 0' },
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleSubmitTest = useCallback(
    (
      responses: Record<string, QuestionResponse>,
      elapsedSeconds: number,
      tabSwitchCount = 0
    ) => {
      if (!activeTest) return;
      const baseResult = evaluateTestAttempt({
        attemptId: `att-${Date.now()}`,
        examId: activeTest.examId,
        examName: activeTest.examName,
        categoryId: activeTest.categoryId,
        categoryName: activeTest.categoryName,
        branch: activeTest.branch,
        mode: activeTest.mode,
        durationSeconds: elapsedSeconds,
        markingScheme: activeTest.markingScheme,
        questions: activeTest.questions,
        responses,
        tabSwitchCount,
      });

      const result: TestAttemptResult = {
        ...baseResult,
        studentId: erpStudent.studentId,
        batchCode: erpStudent.batchCode,
      };

      const updated = saveAttempt(result);
      setAttempts(updated);
      setActiveResult(result);
      setActiveTest(null);
      setActiveTab('results');

      if (erpConfig.autoSyncOnSubmit || erpConfig.postMessageEnabled) {
        const payload = buildErpAttemptPayload(result, erpStudent, result.bloomsBreakdown);
        const postedToFrame = erpConfig.postMessageEnabled
          ? dispatchErpParentFrameEvent(payload)
          : false;
        const syncEntry: ErpSyncRecord = {
          id: `sync-${Date.now()}`,
          attemptId: result.id,
          examName: result.examName,
          studentId: erpStudent.studentId,
          rollNumber: erpStudent.rollNumber,
          score: result.score,
          maxScore: result.maxScore,
          accuracy: result.accuracy,
          syncedAt: new Date().toISOString(),
          status: postedToFrame ? 'Dispatched (ERP Frame)' : 'Queued',
          target: erpConfig.webhookUrl || erpConfig.erpBaseUrl,
          note: postedToFrame
            ? 'Live event emitted to ClassTurn ERP frame.'
            : 'Attempt queued for ClassTurn ERP mentor monitor & CSV export.',
        };
        setErpSyncLog(saveErpSyncRecord(syncEntry));
      }
    },
    [activeTest, erpConfig, erpStudent]
  );

  const handleImportQuestions = useCallback((newQuestions: McqQuestion[]) => {
    setCustomQuestions((prev) => {
      const existingIds = new Set(prev.map((q) => q.id));
      const deduped = newQuestions.filter((q) => !existingIds.has(q.id));
      const next = [...deduped, ...prev];
      saveCustomQuestions(next);
      return next;
    });
  }, []);

  const handleAddLiveBatch = useCallback(
    (batch: UniformMcqBatchPayload, questions: McqQuestion[]) => {
      setLiveBatches((prev) => [...prev, batch]);
      handleImportQuestions(questions);
    },
    [handleImportQuestions]
  );

  const handleLoadDriveQuestions = useCallback(
    (batchTitle: string, questions: McqQuestion[]) => {
      if (questions.length === 0) return;
      setActiveTest({
        examId: `drive-${Date.now()}`,
        examName: batchTitle,
        categoryId: questions[0].categoryId,
        categoryName: 'Question Bank Batch',
        branch: questions[0].branch,
        mode: 'practice',
        durationMinutes: Math.max(10, Math.ceil(questions.length * 1.2)),
        markingScheme: { correctMarks: 2, wrongPenalty: 0.5, label: '+2 / -0.50' },
        questions: questions.map(enrichMcqQuestion),
      });
      setActiveTab('test');
    },
    []
  );

  const handleRetryFromResult = useCallback(() => {
    if (!activeResult) return;
    const qs = activeResult.questionIds
      .map((id) => allQuestions.find((q) => q.id === id))
      .filter((q): q is McqQuestion => Boolean(q));
    if (qs.length === 0) return;
    setActiveTest({
      examId: activeResult.examId,
      examName: activeResult.examName,
      categoryId: activeResult.categoryId,
      categoryName: activeResult.categoryName,
      branch: activeResult.branch,
      mode: activeResult.mode,
      durationMinutes: Math.max(10, Math.ceil(qs.length * 1.5)),
      markingScheme: activeResult.markingScheme,
      questions: qs,
    });
    setActiveTab('test');
  }, [activeResult, allQuestions]);

  const handleClearHistory = useCallback(() => {
    clearAttempts();
    setAttempts([]);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1E21]">
      <Header
        activeTab={activeTab}
        onNavigate={(tab) => {
          if (tab !== 'catalog') setSelectedCategoryId(null);
          setActiveTab(tab);
        }}
        onQuickMock={handleStartQuickMixedTest}
        isTestActive={Boolean(activeTest)}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
      />

      <div className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            categories={EXAM_CATEGORIES}
            totalQuestions={allQuestions.length}
            totalTracks={allTracks.length}
            visualQuestionsCount={visualQuestionsCount}
            pyqQuestionsCount={pyqQuestionsCount}
            advancedFormatCount={ADVANCED_FORMAT_QUESTIONS.length}
            completedAttemptsCount={attempts.length}
            erpStudent={erpStudent}
            preparedBankIndex={preparedBankIndex}
            onStartPreparedBook={handleStartPreparedBook}
            onExportPreparedBook={handleExportPreparedBook}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              setActiveTab('catalog');
            }}
            onNavigate={(tab) => setActiveTab(tab)}
            onStartVisualPyqPractice={handleStartVisualPyqPractice}
            onStartMultiFormatTest={() => handleStartMultiFormatTest('practice')}
            onOpenQBankBuilder={() => setQbankBuilderOpen(true)}
            onStartQuickMixedTest={handleStartQuickMixedTest}
          />
        )}

        {activeTab === 'catalog' && (
          <ExamCatalogView
            categories={EXAM_CATEGORIES}
            tracks={allTracks}
            questions={allQuestions}
            selectedCategoryId={selectedCategoryId}
            preparedBankIndex={preparedBankIndex}
            onStartPreparedBook={handleStartPreparedBook}
            onExportPreparedBook={handleExportPreparedBook}
            onSelectCategory={setSelectedCategoryId}
            onStartExam={handleStartExamTrack}
            onStartCategoryPractice={handleStartCategoryPractice}
            onStartCustomFilteredTest={handleStartCustomFilteredTest}
            onOpenQBankBuilder={() => setQbankBuilderOpen(true)}
            onStartMultiFormatTest={handleStartMultiFormatTest}
            onBackHome={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'test' && activeTest && (
          <TestRunnerView
            key={activeTest.examId + activeTest.mode + activeTest.questions.length}
            config={activeTest}
            studentLabel={`${erpStudent.studentName} (${erpStudent.rollNumber})`}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onReportQuestionIssue={handleReportQuestionIssue}
            onSubmitTest={handleSubmitTest}
            onExitTest={() => {
              setActiveTest(null);
              setActiveTab('catalog');
            }}
          />
        )}

        {activeTab === 'results' && activeResult && (
          <ResultsView
            result={activeResult}
            allQuestions={allQuestions}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onRetryTest={handleRetryFromResult}
            onBackToCatalog={() => setActiveTab('catalog')}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            attempts={attempts}
            allQuestions={allQuestions}
            bookmarkedIds={bookmarkedIds}
            erpStudent={erpStudent}
            onSyncReportToErp={handleSyncLatestToErp}
            onOpenErpHub={() => setActiveTab('erp')}
            onPracticeMistakes={handlePracticeMistakes}
            onViewAttempt={(attempt) => {
              setActiveResult(attempt);
              setActiveTab('results');
            }}
            onToggleBookmark={handleToggleBookmark}
            onClearHistory={handleClearHistory}
            onGoToCatalog={() => setActiveTab('catalog')}
            onOpenQBankBuilder={() => setQbankBuilderOpen(true)}
          />
        )}

        {activeTab === 'erp' && (
          <ErpFacultyView
            attempts={attempts}
            allQuestions={allQuestions}
            erpStudent={erpStudent}
            erpConfig={erpConfig}
            erpSyncLog={erpSyncLog}
            issueReports={issueReports}
            onToggleIssueReportStatus={handleToggleIssueReportStatus}
            onUpdateErpStudent={handleUpdateErpStudent}
            onUpdateErpConfig={handleUpdateErpConfig}
            onSyncLatestToErp={handleSyncLatestToErp}
            isCheckingAuth={isCheckingAuth}
            needsAuth={needsAuth}
            isSigningIn={isSigningIn}
            authNotice={authNotice}
            rememberedEmail={rememberedEmail}
            driveUser={driveUser}
            driveToken={driveToken}
            onDriveSignIn={handleGoogleSignIn}
            onDriveSignOut={handleGoogleSignOut}
            onDriveAuthExpired={handleDriveAuthExpired}
            batches={uniformBatches}
            openSources={OPEN_MCQ_SOURCES}
            onLoadDriveQuestions={handleLoadDriveQuestions}
            onAddLiveBatch={handleAddLiveBatch}
            onLaunchBatchTest={handleLaunchBatchTest}
          />
        )}
      </div>

      {/* Custom QBank Test Builder Modal */}
      <CustomQBankBuilderModal
        open={qbankBuilderOpen}
        onClose={() => setQbankBuilderOpen(false)}
        categories={EXAM_CATEGORIES}
        allQuestions={allQuestions}
        attempts={attempts}
        bookmarkedIds={bookmarkedIds}
        onLaunchCustomTest={(title, branchLabel, qs, mode) => {
          setQbankBuilderOpen(false);
          handleStartCustomFilteredTest(title, branchLabel, qs, mode);
        }}
      />

      {/* Quiet ClassTurn Footer with Legally Compliant CC Attribution */}
      <footer className="border-t border-[#E2E8EA] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A6570]">
          <p>
            ClassTurn MCQ · Selected educational questions &amp; diagrams licensed under Creative
            Commons (CC0 / CC-BY 4.0 / CC-BY-SA 4.0)
          </p>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className="font-semibold text-[#167C73] hover:underline"
            >
              Exam Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('progress')}
              className="font-semibold text-[#167C73] hover:underline"
            >
              My Progress
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('erp')}
              className="font-semibold text-[#167C73] hover:underline"
            >
              Faculty &amp; ERP
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
