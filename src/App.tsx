import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ExamCatalogView } from './components/ExamCatalogView';
import { TestRunnerView, type ActiveTestConfig } from './components/TestRunnerView';
import { ResultsView } from './components/ResultsView';
import { ProgressView } from './components/ProgressView';
import { CustomQBankBuilderModal } from './components/CustomQBankBuilderModal';
import { EXAM_CATEGORIES } from './data/examsAndQuestions';
import type {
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
import { evaluateTestAttempt } from './utils/examEngine';
import { enrichMcqQuestion } from './utils/bloomsTaxonomy';
import {
  cleanChapterTitle,
  loadClassturnPreparedBank,
  questionMatchesTrack,
  type BankBookSummary,
  type ClassturnBankIndex,
} from './utils/classturnBankLoader';
import {
  clearAttempts,
  loadAttempts,
  loadBookmarks,
  loadCustomQuestions,
  saveAttempt,
  saveBookmarks,
  saveIssueReport,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<PortalTab>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'catalog';
    return 'home';
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState<ExamCategoryId | null>(null);
  const [attempts, setAttempts] = useState<TestAttemptResult[]>(() => loadAttempts());
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => loadBookmarks());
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

  const handleToggleBookmark = useCallback((questionId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleReportQuestionIssue = useCallback(
    (draft: Omit<QuestionIssueReport, 'id' | 'reportedAt' | 'status'>) => {
      const report: QuestionIssueReport = {
        ...draft,
        id: `rep-${Date.now()}`,
        reportedAt: new Date().toISOString(),
        status: 'Open',
      };
      saveIssueReport(report);
    },
    []
  );

  const handleStartPreparedBook = useCallback(
    (book: BankBookSummary, mode: TestMode) => {
      const fullTrackId = `ct-bank-${book.subjectId}-full`;
      const qs = allQuestions.filter((q) => questionMatchesTrack(q, fullTrackId));
      if (qs.length === 0) return;
      setActiveResult(null);
      setActiveTest({
        examId: fullTrackId,
        examName: book.title,
        categoryId: book.categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === book.categoryId)?.name ?? book.subject,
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

  const handleStartPreparedChapter = useCallback(
    (book: BankBookSummary, chapterCode: string, mode: TestMode) => {
      const trackId = `ct-bank-${book.subjectId}-${chapterCode}`;
      const qs = allQuestions.filter((q) => questionMatchesTrack(q, trackId));
      if (qs.length === 0) return;
      const ch = book.chapters.find((c) => c.chapterCode === chapterCode);
      const chTitle = ch ? cleanChapterTitle(ch.chapterTitle, ch.chapterCode) : '';
      const chLabel = ch && ch.chapterNo > 0 ? `Ch ${ch.chapterNo}` : 'Overview';
      setActiveResult(null);
      setActiveTest({
        examId: trackId,
        examName: chTitle ? `${book.title} · ${chLabel}: ${chTitle}` : `${book.title} · ${chLabel}`,
        categoryId: book.categoryId,
        categoryName:
          EXAM_CATEGORIES.find((c) => c.id === book.categoryId)?.name ?? book.subject,
        branch: book.branch,
        mode,
        durationMinutes: Math.max(8, Math.ceil(qs.length * 1.1)),
        markingScheme: book.markingScheme,
        questions: qs,
      });
      setActiveTab('test');
    },
    [allQuestions]
  );

  const handleStartExamTrack = useCallback(
    (track: ExamTrack, mode: TestMode) => {
      const cat = EXAM_CATEGORIES.find((c) => c.id === track.categoryId);
      const qs =
        track.id === 'imported-open-pack'
          ? customQuestions.map(enrichMcqQuestion)
          : allQuestions.filter((q) => questionMatchesTrack(q, track.id));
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

    // Sample up to 15 real questions evenly across available chapters/subjects
    const byChapter = new Map<string, McqQuestion[]>();
    for (const q of allQuestions) {
      const bucketKey = `${q.examId}`;
      const list = byChapter.get(bucketKey) ?? [];
      list.push(q);
      byChapter.set(bucketKey, list);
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
      const result = evaluateTestAttempt({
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

      const updated = saveAttempt(result);
      setAttempts(updated);
      setActiveResult(result);
      setActiveTest(null);
      setActiveTab('results');
    },
    [activeTest]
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
        hasQuestions={allQuestions.length > 0}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
      />

      <div className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            totalQuestions={allQuestions.length}
            completedAttemptsCount={attempts.length}
            isLoadingBank={isLoadingBank}
            preparedBankIndex={preparedBankIndex}
            onStartPreparedBook={handleStartPreparedBook}
            onStartPreparedChapter={handleStartPreparedChapter}
            onNavigate={(tab) => setActiveTab(tab)}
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
            onBackToCatalog={() => setActiveTab('catalog')}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            attempts={attempts}
            allQuestions={allQuestions}
            bookmarkedIds={bookmarkedIds}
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
      </div>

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

      <footer className="border-t border-[#E4E6EB] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#65676B]">
          <p className="font-medium text-[#1C1E21]">ClassTurn MCQ Practice Portal</p>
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
            <a href="/" className="font-semibold text-[#167C73] hover:underline">
              ClassTurn Home
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
