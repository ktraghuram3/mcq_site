import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ExamCatalogView } from './components/ExamCatalogView';
import { TestRunnerView, type ActiveTestConfig } from './components/TestRunnerView';
import { ResultsView } from './components/ResultsView';
import { ProgressView } from './components/ProgressView';
import { FacultyMonitorView } from './components/FacultyMonitorView';
import { CampusLoginModal } from './components/CampusLoginModal';
import { CustomQBankBuilderModal } from './components/CustomQBankBuilderModal';
import { EXAM_CATEGORIES } from './data/examsAndQuestions';
import type {
  AssignedMcqTest,
  CampusUserAccount,
  ExamCategory,
  ExamCategoryId,
  ExamTrack,
  McqQuestion,
  PortalTab,
  QuestionIssueReport,
  QuestionResponse,
  TestAttemptResult,
  TestMode,
} from './types/portal';
import {
  isFacultyRole,
  loadActiveCampusUser,
  saveActiveCampusUser,
  signOutCampusUser,
} from './utils/campusAuth';
import { evaluateTestAttempt } from './utils/examEngine';
import { enrichMcqQuestion } from './utils/bloomsTaxonomy';
import {
  loadClassturnPreparedBank,
  questionMatchesTrack,
  type BankBookSummary,
  type ClassturnBankIndex,
  type SubjectUnitGroup,
  type UnitTestSet,
} from './utils/classturnBankLoader';
import {
  clearAttemptsForUser,
  deleteAssignedTest,
  loadAssignedTests,
  loadAttempts,
  loadBookmarks,
  loadCustomQuestions,
  loadIssueReports,
  saveAssignedTest,
  saveAttempt,
  saveBookmarks,
  saveIssueReport,
  subscribeMcqSync,
  toggleIssueReportStatus,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<PortalTab>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'catalog';
    return 'home';
  });

  const [activeUser, setActiveUser] = useState<CampusUserAccount | null>(() =>
    loadActiveCampusUser()
  );
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState<ExamCategoryId | null>(null);
  const [allAttempts, setAllAttempts] = useState<TestAttemptResult[]>(() => loadAttempts());
  const [assignedTests, setAssignedTests] = useState<AssignedMcqTest[]>(() =>
    loadAssignedTests()
  );
  const [issueReports, setIssueReports] = useState<QuestionIssueReport[]>(() =>
    loadIssueReports()
  );
  const bookmarkUserKey = activeUser?.code.toLowerCase();
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    loadBookmarks(loadActiveCampusUser()?.code.toLowerCase())
  );
  const [customQuestions] = useState<McqQuestion[]>(() => loadCustomQuestions());
  const [qbankBuilderOpen, setQbankBuilderOpen] = useState(false);
  const [isLoadingBank, setIsLoadingBank] = useState(true);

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
  const [activeTest, setActiveTest] = useState<ActiveTestConfig | null>(null);
  const [activeResult, setActiveResult] = useState<TestAttemptResult | null>(null);

  useEffect(() => {
    document.body.classList.toggle('ct-theme-dark', darkMode);
    try {
      localStorage.setItem('ct_theme', darkMode ? 'dark' : 'light');
      localStorage.setItem('classturn_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  // Live cross-tab sync so open Faculty Monitor updates instantly when Students submit tests
  useEffect(() => {
    return subscribeMcqSync((kind) => {
      if (kind === 'attempts') setAllAttempts(loadAttempts());
      else if (kind === 'assignments') setAssignedTests(loadAssignedTests());
      else if (kind === 'issues') setIssueReports(loadIssueReports());
    });
  }, []);

  // Reload bookmarks when signed-in user changes
  useEffect(() => {
    setBookmarkedIds(loadBookmarks(bookmarkUserKey));
  }, [bookmarkUserKey]);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingBank(true);
    loadClassturnPreparedBank()
      .then((loaded) => {
        if (cancelled) return;
        if (loaded.index) setPreparedBankIndex(loaded.index);
        setPreparedQuestions(loaded.questions);
        setPreparedTracks(loaded.tracks);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingBank(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allQuestions = useMemo(() => {
    const seen = new Set<string>();
    const combined: McqQuestion[] = [];
    for (const q of [...preparedQuestions, ...customQuestions]) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      combined.push(enrichMcqQuestion(q));
    }
    return combined;
  }, [preparedQuestions, customQuestions]);

  const userAttempts = useMemo(() => {
    if (!activeUser) return allAttempts.filter((a) => !a.studentId);
    return allAttempts.filter(
      (a) =>
        a.studentId === activeUser.id ||
        (a.rollNumber && a.rollNumber.toLowerCase() === activeUser.code.toLowerCase())
    );
  }, [allAttempts, activeUser]);

  const allTracks = useMemo(() => {
    if (customQuestions.length === 0) return preparedTracks;
    const customTrack: ExamTrack = {
      id: 'imported-open-pack',
      categoryId: customQuestions[0].categoryId,
      name: 'Additional Practice Set',
      branch: customQuestions[0].branch,
      code: 'Custom',
      description: `${customQuestions.length} questions`,
      durationMinutes: Math.max(5, Math.ceil(customQuestions.length * 1.2)),
      markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
      subjects: Array.from(new Set(customQuestions.map((q) => q.subject))),
    };
    return [...preparedTracks, customTrack];
  }, [preparedTracks, customQuestions]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, selectedCategoryId]);

  const handleSignedIn = useCallback((account: CampusUserAccount) => {
    saveActiveCampusUser(account);
    setActiveUser(account);
    if (isFacultyRole(account.role)) {
      setActiveTab('faculty');
    } else {
      setActiveTab('home');
    }
  }, []);

  const handleSignOut = useCallback(() => {
    signOutCampusUser();
    setActiveUser(null);
    if (activeTab === 'faculty') setActiveTab('home');
  }, [activeTab]);

  const handleToggleBookmark = useCallback(
    (questionId: string) => {
      setBookmarkedIds((prev) => {
        const next = prev.includes(questionId)
          ? prev.filter((id) => id !== questionId)
          : [...prev, questionId];
        saveBookmarks(next, bookmarkUserKey);
        return next;
      });
    },
    [bookmarkUserKey]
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

  const handleToggleIssueStatus = useCallback((reportId: string) => {
    setIssueReports(toggleIssueReportStatus(reportId));
  }, []);

  const handleCreateAssignment = useCallback((asgn: AssignedMcqTest) => {
    setAssignedTests(saveAssignedTest(asgn));
  }, []);

  const handleDeleteAssignment = useCallback((assignmentId: string) => {
    setAssignedTests(deleteAssignedTest(assignmentId));
  }, []);

  const handleStartAssignedTest = useCallback(
    (asgn: AssignedMcqTest) => {
      const pool = allQuestions.filter((q) => questionMatchesTrack(q, asgn.trackId));
      if (pool.length === 0) return;
      const qs = pool.slice(0, Math.min(asgn.questionCount, pool.length));
      setActiveResult(null);
      setActiveTest({
        examId: asgn.trackId,
        examName: asgn.title,
        categoryId: qs[0].categoryId,
        categoryName: asgn.bookTitle,
        branch: asgn.targetDepartment === 'ALL' ? 'Assigned Test' : asgn.targetDepartment,
        mode: asgn.mode,
        durationMinutes: asgn.durationMinutes,
        markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
        questions: qs,
        assignmentId: asgn.id,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleStartPreparedBook = useCallback(
    (book: BankBookSummary, mode: TestMode) => {
      const fullTrackId = `ct-bank-${book.subjectId}-full`;
      const pool = allQuestions.filter((q) => questionMatchesTrack(q, fullTrackId));
      if (pool.length === 0) return;
      const qs = mode === 'exam' ? [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(20, pool.length)) : pool;
      setActiveResult(null);
      setActiveTest({
        examId: fullTrackId,
        examName: mode === 'exam' ? `${book.title} — 20-MCQ Mock` : book.title,
        categoryId: book.categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === book.categoryId)?.name ?? book.subject,
        branch: book.branch,
        mode,
        durationMinutes: Math.max(10, Math.ceil(qs.length * 1.0)),
        markingScheme: book.markingScheme,
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleStartUnitTestSet = useCallback(
    (book: BankBookSummary, unit: SubjectUnitGroup, testSet: UnitTestSet, mode: TestMode) => {
      if (testSet.questions.length === 0) return;
      setActiveResult(null);
      setActiveTest({
        examId: testSet.id,
        examName: `${book.title} · ${unit.unitName} — Test ${testSet.setNumber}`,
        categoryId: book.categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === book.categoryId)?.name ?? book.subject,
        branch: unit.unitName,
        mode,
        durationMinutes: testSet.durationMinutes,
        markingScheme: book.markingScheme,
        questions: testSet.questions,
      });
      setActiveTab('test');
    },
    []
  );

  const handleBrowseBookInCatalog = useCallback((book: BankBookSummary) => {
    setSelectedCategoryId(book.categoryId);
    setActiveTab('catalog');
  }, []);

  const handleStartExamTrack = useCallback(
    (track: ExamTrack, mode: TestMode) => {
      const cat = EXAM_CATEGORIES.find((c) => c.id === track.categoryId);
      const qs =
        track.id === 'imported-open-pack'
          ? customQuestions.map(enrichMcqQuestion)
          : allQuestions.filter((q) => questionMatchesTrack(q, track));
      if (qs.length === 0) return;

      setActiveResult(null);
      setActiveTest({
        examId: track.id,
        examName: track.name,
        categoryId: track.categoryId,
        categoryName: cat?.name ?? track.branch,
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

  const handleStartCategoryPractice = useCallback(
    (category: ExamCategory, mode: TestMode) => {
      const qs = allQuestions.filter((q) => q.categoryId === category.id);
      if (qs.length === 0) return;
      const defaultTrack = allTracks.find((t) => t.categoryId === category.id);
      setActiveResult(null);
      setActiveTest({
        examId: `stream-${category.id}`,
        examName: category.name,
        categoryId: category.id,
        categoryName: category.name,
        branch: category.tagline,
        mode,
        durationMinutes: Math.max(15, Math.ceil(qs.length * 1.1)),
        markingScheme: defaultTrack?.markingScheme ?? {
          correctMarks: 4,
          wrongPenalty: 1,
          label: '+4 / -1',
        },
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions, allTracks]
  );

  const handleStartCustomFilteredTest = useCallback(
    (title: string, branchLabel: string, qs: McqQuestion[], mode: TestMode) => {
      if (qs.length === 0) return;
      setActiveResult(null);
      setActiveTest({
        examId: `filtered-${Date.now()}`,
        examName: title,
        categoryId: qs[0].categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === qs[0].categoryId)?.name ?? qs[0].subject,
        branch: branchLabel,
        mode,
        durationMinutes: Math.max(10, Math.ceil(qs.length * 1.1)),
        markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
        questions: qs,
      });
      setActiveTab('test');
    },
    []
  );

  const handleStartQuickMixedTest = useCallback(() => {
    if (activeTest && activeTab !== 'test') {
      setActiveTab('test');
      return;
    }
    if (allQuestions.length === 0) return;

    const byChapter = new Map<string, McqQuestion[]>();
    for (const q of allQuestions) {
      const list = byChapter.get(q.examId) ?? [];
      list.push(q);
      byChapter.set(q.examId, list);
    }

    const picked: McqQuestion[] = [];
    const seen = new Set<string>();
    const targetCount = Math.min(15, allQuestions.length);
    const buckets = Array.from(byChapter.values());
    let round = 0;

    while (picked.length < targetCount) {
      let addedInRound = false;
      for (const bucket of buckets) {
        if (picked.length >= targetCount) break;
        const candidate = bucket[round];
        if (candidate && !seen.has(candidate.id)) {
          picked.push(candidate);
          seen.add(candidate.id);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round += 1;
    }

    if (picked.length === 0) return;
    const subjects = Array.from(new Set(picked.map((q) => q.subject)));

    setActiveResult(null);
    setActiveTest({
      examId: 'quick-mock-test',
      examName: 'Quick Mock Test',
      categoryId: picked[0].categoryId,
      categoryName: subjects.join(' · '),
      branch: subjects.join(' · '),
      mode: 'exam',
      durationMinutes: Math.max(10, Math.ceil(picked.length * 1.0)),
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
      setActiveResult(null);
      setActiveTest({
        examId: 'remedial-mistakes',
        examName: 'Mistake Revision Practice',
        categoryId: qs[0].categoryId,
        categoryName: 'Mistake Revision',
        branch: 'Previously Missed Questions',
        mode: 'practice',
        durationMinutes: Math.max(5, Math.ceil(qs.length * 1.2)),
        markingScheme: { correctMarks: 4, wrongPenalty: 0, label: '+4 / 0' },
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
        studentId: activeUser?.id,
        studentName: activeUser?.fullName,
        rollNumber: activeUser?.code,
        department: activeUser?.department,
        assignmentId: activeTest.assignmentId,
      };

      const updated = saveAttempt(result);
      setAllAttempts(updated);
      setActiveResult(result);
      setActiveTest(null);
      setActiveTab('results');
    },
    [activeTest, activeUser]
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
      durationMinutes: Math.max(10, Math.ceil(qs.length * 1.1)),
      markingScheme: activeResult.markingScheme,
      questions: qs,
      assignmentId: activeResult.assignmentId,
    });
    setActiveTab('test');
  }, [activeResult, allQuestions]);

  const handleClearHistory = useCallback(() => {
    setAllAttempts(clearAttemptsForUser(activeUser?.id));
  }, [activeUser]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1E21]">
      <Header
        activeTab={activeTab}
        activeUser={activeUser}
        onNavigate={(tab) => {
          if (tab !== 'catalog') setSelectedCategoryId(null);
          setActiveTab(tab);
        }}
        onQuickMock={handleStartQuickMixedTest}
        onOpenLogin={() => setLoginModalOpen(true)}
        onSignOut={handleSignOut}
        isTestActive={Boolean(activeTest)}
        hasQuestions={allQuestions.length > 0}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
      />

      <div className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            totalQuestions={allQuestions.length}
            allQuestions={allQuestions}
            completedAttemptsCount={userAttempts.length}
            isLoadingBank={isLoadingBank}
            activeUser={activeUser}
            studentAttempts={userAttempts}
            assignedTests={assignedTests}
            preparedBankIndex={preparedBankIndex}
            onStartPreparedBook={handleStartPreparedBook}
            onStartUnitTestSet={handleStartUnitTestSet}
            onStartAssignedTest={handleStartAssignedTest}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenQBankBuilder={() => setQbankBuilderOpen(true)}
            onStartQuickMixedTest={handleStartQuickMixedTest}
            onBrowseBookInCatalog={handleBrowseBookInCatalog}
          />
        )}

        {activeTab === 'catalog' && (
          <ExamCatalogView
            categories={EXAM_CATEGORIES}
            tracks={allTracks}
            questions={allQuestions}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            onStartExam={handleStartExamTrack}
            onStartCategoryPractice={handleStartCategoryPractice}
            onStartCustomFilteredTest={handleStartCustomFilteredTest}
            onOpenQBankBuilder={() => setQbankBuilderOpen(true)}
            onBackHome={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'test' && activeTest && (
          <TestRunnerView
            key={activeTest.examId + activeTest.mode + activeTest.questions.length}
            config={activeTest}
            reporterLabel={
              activeUser ? `${activeUser.fullName} (${activeUser.code})` : 'Student'
            }
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onReportQuestionIssue={handleReportQuestionIssue}
            onSubmitTest={handleSubmitTest}
            onExitTest={() => {
              setActiveTest(null);
              setActiveTab('home');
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
            onBackToCatalog={() =>
              setActiveTab(isFacultyRole(activeUser?.role) ? 'faculty' : 'catalog')
            }
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            attempts={userAttempts}
            allQuestions={allQuestions}
            bookmarkedIds={bookmarkedIds}
            activeUser={activeUser}
            onOpenLogin={() => setLoginModalOpen(true)}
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

        {activeTab === 'faculty' && isFacultyRole(activeUser?.role) && activeUser && (
          <FacultyMonitorView
            facultyUser={activeUser}
            books={preparedBankIndex?.books ?? []}
            allAttempts={allAttempts}
            assignedTests={assignedTests}
            issueReports={issueReports}
            onCreateAssignment={handleCreateAssignment}
            onDeleteAssignment={handleDeleteAssignment}
            onToggleIssueStatus={handleToggleIssueStatus}
            onInspectAttempt={(attempt) => {
              setActiveResult(attempt);
              setActiveTab('results');
            }}
          />
        )}
      </div>

      <CampusLoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSignedIn={handleSignedIn}
        activeUser={activeUser}
      />

      <CustomQBankBuilderModal
        open={qbankBuilderOpen}
        onClose={() => setQbankBuilderOpen(false)}
        categories={EXAM_CATEGORIES}
        allQuestions={allQuestions}
        attempts={userAttempts}
        bookmarkedIds={bookmarkedIds}
        onLaunchCustomTest={(title, branchLabel, qs, mode) => {
          setQbankBuilderOpen(false);
          handleStartCustomFilteredTest(title, branchLabel, qs, mode);
        }}
      />

      <footer className="border-t border-[#E4E6EB] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#65676B]">
          <p className="font-medium text-[#1C1E21]">
            © ClassTurn · MCQ Practice &amp; Assessment Portal
          </p>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="font-semibold text-[#167C73] hover:underline"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className="font-semibold text-[#167C73] hover:underline"
            >
              Question Bank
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
              onClick={() =>
                isFacultyRole(activeUser?.role)
                  ? setActiveTab('faculty')
                  : setLoginModalOpen(true)
              }
              className="font-semibold text-[#167C73] hover:underline"
            >
              Faculty Monitor
            </button>
            <a href="/" className="font-semibold text-[#167C73] hover:underline">
              ClassTurn Home
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
