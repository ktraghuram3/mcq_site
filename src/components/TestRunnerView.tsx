import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Languages,
  MessageSquareWarning,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ExamCategoryId,
  LanguageDisplayMode,
  MarkingScheme,
  McqQuestion,
  QuestionIssueReport,
  QuestionResponse,
  TestMode,
} from '../types/portal';
import {
  computePaletteSummary,
  formatQuestionFormatLabel,
  formatTimer,
  getQuestionFormat,
  isResponseAnswered,
  isResponseCorrect,
} from '../utils/examEngine';
import {
  classifyQuestionBlooms,
  formatPublicLicenseLabel,
  formatPyqLabel,
  getQuestionPyqInfo,
} from '../utils/bloomsTaxonomy';
import { McqVisualMedia } from './McqVisualMedia';
import { ScientificCalculatorDrawer } from './ScientificCalculatorDrawer';

export interface ActiveTestConfig {
  examId: string;
  examName: string;
  categoryId: ExamCategoryId;
  categoryName: string;
  branch: string;
  mode: TestMode;
  durationMinutes: number;
  markingScheme: MarkingScheme;
  questions: McqQuestion[];
}

interface TestRunnerViewProps {
  config: ActiveTestConfig;
  studentLabel: string;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onReportQuestionIssue: (report: Omit<QuestionIssueReport, 'id' | 'reportedAt' | 'status'>) => void;
  onSubmitTest: (
    responses: Record<string, QuestionResponse>,
    elapsedSeconds: number,
    tabSwitchCount: number
  ) => void;
  onExitTest: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const REPORT_REASONS: QuestionIssueReport['reason'][] = [
  'Wrong Answer Key',
  'Typo or Formula Error',
  'Unclear Diagram / Media',
  'Hindi Translation Issue',
  'Out of Syllabus',
];

export function TestRunnerView({
  config,
  studentLabel,
  bookmarkedIds,
  onToggleBookmark,
  onReportQuestionIssue,
  onSubmitTest,
  onExitTest,
}: TestRunnerViewProps) {
  const totalTimeSeconds = config.durationMinutes * 60;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(
    config.mode === 'exam' ? totalTimeSeconds : 0
  );
  const [isPaused, setIsPaused] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [langMode, setLangMode] = useState<LanguageDisplayMode>('en');
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [proctorAlertVisible, setProctorAlertVisible] = useState(false);

  // Practice mode explicit check-answer state for NAT and MSQ
  const [checkedPracticeIds, setCheckedPracticeIds] = useState<Record<string, boolean>>({});

  // Report Issue modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<QuestionIssueReport['reason']>('Wrong Answer Key');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmittedNotice, setReportSubmittedNotice] = useState<string | null>(null);

  const [responses, setResponses] = useState<Record<string, QuestionResponse>>(() => {
    const first = config.questions[0];
    if (!first) return {};
    return {
      [first.id]: {
        selectedIndex: null,
        selectedIndices: [],
        numericalValue: '',
        timeSpentSeconds: 0,
        markedForReview: false,
        visited: true,
      },
    };
  });

  const currentQuestion = config.questions[currentIndex];
  const currentQuestionIdRef = useRef<string | null>(currentQuestion?.id ?? null);
  currentQuestionIdRef.current = currentQuestion?.id ?? null;

  const currentResponse: QuestionResponse = currentQuestion
    ? responses[currentQuestion.id] ?? {
        selectedIndex: null,
        selectedIndices: [],
        numericalValue: '',
        timeSpentSeconds: 0,
        markedForReview: false,
        visited: true,
      }
    : {
        selectedIndex: null,
        selectedIndices: [],
        numericalValue: '',
        timeSpentSeconds: 0,
        markedForReview: false,
        visited: true,
      };

  // Master test timer + per-question time tracker (ticks once per second)
  useEffect(() => {
    if (isPaused || confirmSubmitOpen || reportOpen) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (config.mode === 'exam' && prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return config.mode === 'exam' ? prev - 1 : prev + 1;
      });

      const activeQId = currentQuestionIdRef.current;
      if (activeQId) {
        setResponses((prev) => {
          const existing = prev[activeQId];
          return {
            ...prev,
            [activeQId]: {
              selectedIndex: existing?.selectedIndex ?? null,
              selectedIndices: existing?.selectedIndices ?? [],
              numericalValue: existing?.numericalValue ?? '',
              markedForReview: existing?.markedForReview ?? false,
              visited: true,
              timeSpentSeconds: (existing?.timeSpentSeconds ?? 0) + 1,
            },
          };
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPaused, confirmSubmitOpen, reportOpen, config.mode]);

  // Live anti-cheat tab-switch proctoring in Timed CBT Exam mode
  useEffect(() => {
    if (config.mode !== 'exam') return;
    const handleVisibility = () => {
      if (document.hidden && !isPaused && !confirmSubmitOpen) {
        setTabSwitchCount((c) => c + 1);
        setProctorAlertVisible(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [config.mode, isPaused, confirmSubmitOpen]);

  // Auto-submit when CBT countdown reaches 0
  useEffect(() => {
    if (config.mode === 'exam' && secondsLeft === 0) {
      onSubmitTest(responses, totalTimeSeconds, tabSwitchCount);
    }
  }, [config.mode, secondsLeft, onSubmitTest, responses, totalTimeSeconds, tabSwitchCount]);

  const markVisited = (index: number) => {
    const target = config.questions[index];
    if (!target) return;
    setResponses((prev) => {
      const existing = prev[target.id];
      if (existing?.visited) return prev;
      return {
        ...prev,
        [target.id]: {
          selectedIndex: existing?.selectedIndex ?? null,
          selectedIndices: existing?.selectedIndices ?? [],
          numericalValue: existing?.numericalValue ?? '',
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
          markedForReview: existing?.markedForReview ?? false,
          visited: true,
        },
      };
    });
  };

  const goToQuestion = (index: number) => {
    if (index < 0 || index >= config.questions.length) return;
    markVisited(index);
    setCurrentIndex(index);
  };

  const selectSingleOption = (optIndex: number) => {
    if (!currentQuestion) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id];
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          selectedIndex: optIndex,
          markedForReview: existing?.markedForReview ?? false,
          visited: true,
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
        },
      };
    });
  };

  const toggleMsqOption = (optIndex: number) => {
    if (!currentQuestion) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id];
      const curr = existing?.selectedIndices ?? [];
      const next = curr.includes(optIndex)
        ? curr.filter((i) => i !== optIndex)
        : [...curr, optIndex].sort((a, b) => a - b);
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          selectedIndex: next[0] ?? null,
          selectedIndices: next,
          markedForReview: existing?.markedForReview ?? false,
          visited: true,
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
        },
      };
    });
  };

  const updateNumericalValue = (value: string) => {
    if (!currentQuestion) return;
    // Allow digits, optional leading minus, single decimal point
    if (!/^-?\d*\.?\d*$/.test(value)) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id];
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          selectedIndex: null,
          numericalValue: value,
          markedForReview: existing?.markedForReview ?? false,
          visited: true,
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
        },
      };
    });
  };

  const clearResponse = () => {
    if (!currentQuestion) return;
    setCheckedPracticeIds((prev) => {
      const copy = { ...prev };
      delete copy[currentQuestion.id];
      return copy;
    });
    setResponses((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        selectedIndex: null,
        selectedIndices: [],
        numericalValue: '',
        timeSpentSeconds: prev[currentQuestion.id]?.timeSpentSeconds ?? 0,
        markedForReview: prev[currentQuestion.id]?.markedForReview ?? false,
        visited: true,
      },
    }));
  };

  const toggleMarkForReviewAndNext = () => {
    if (!currentQuestion) return;
    setResponses((prev) => {
      const existing = prev[currentQuestion.id];
      return {
        ...prev,
        [currentQuestion.id]: {
          selectedIndex: existing?.selectedIndex ?? null,
          selectedIndices: existing?.selectedIndices ?? [],
          numericalValue: existing?.numericalValue ?? '',
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
          markedForReview: !(existing?.markedForReview ?? false),
          visited: true,
        },
      };
    });
    if (currentIndex < config.questions.length - 1) {
      goToQuestion(currentIndex + 1);
    }
  };

  const handleSubmitIssueReport = () => {
    if (!currentQuestion) return;
    onReportQuestionIssue({
      questionId: currentQuestion.id,
      questionSnippet: currentQuestion.question.slice(0, 120),
      examName: config.examName,
      subject: currentQuestion.subject,
      reason: reportReason,
      details: reportDetails.trim() || 'Flagged by student during CBT session.',
      reportedBy: studentLabel,
    });
    setReportOpen(false);
    setReportDetails('');
    setReportSubmittedNotice('Question issue logged for Faculty & ERP review.');
    window.setTimeout(() => setReportSubmittedNotice(null), 4000);
  };

  const paletteSummary = useMemo(
    () => computePaletteSummary(config.questions, responses),
    [config.questions, responses]
  );

  const elapsedSeconds =
    config.mode === 'exam' ? totalTimeSeconds - secondsLeft : secondsLeft;

  const isBookmarked = currentQuestion
    ? bookmarkedIds.includes(currentQuestion.id)
    : false;

  if (!currentQuestion) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-base text-[#5A6570] mb-4">No questions found for this test paper.</p>
        <button
          type="button"
          onClick={onExitTest}
          className="px-4 py-2 rounded-lg bg-[#167C73] text-white text-sm font-semibold"
        >
          Back to Catalog
        </button>
      </main>
    );
  }

  const qFormat = getQuestionFormat(currentQuestion);
  const currentAnswered = isResponseAnswered(currentQuestion, currentResponse);
  const currentCorrect = isResponseCorrect(currentQuestion, currentResponse);
  const showInstantFeedback =
    config.mode === 'practice' &&
    (qFormat === 'nat' || qFormat === 'msq'
      ? Boolean(checkedPracticeIds[currentQuestion.id])
      : currentAnswered);

  const expectedMsqIndices = currentQuestion.correctIndices ?? [currentQuestion.correctIndex];
  const currentQuestionSeconds = currentResponse.timeSpentSeconds ?? 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Exam Status Bar */}
      <section
        aria-label="Exam session bar"
        className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] px-4 sm:px-6 py-4 mb-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <h1 className="font-display font-bold text-lg sm:text-xl text-[#1C1E21]">
            {config.examName}
          </h1>
          <p className="text-xs text-[#5A6570] mt-0.5 tabular-nums">
            <span>{config.branch}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{config.mode === 'exam' ? 'Timed CBT Exam' : 'Practice Mode'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Marking {config.markingScheme.label}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Bilingual Display Toggle */}
          <div
            role="group"
            aria-label="Question language mode"
            className="inline-flex items-center p-0.5 bg-[#F3F6F7] rounded-xl border border-[#DCE5E4]"
          >
            <button
              type="button"
              onClick={() => setLangMode('en')}
              aria-pressed={langMode === 'en'}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                langMode === 'en' ? 'bg-[#167C73] text-white' : 'text-[#5A6570] hover:text-[#1C1E21]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLangMode('bilingual')}
              aria-pressed={langMode === 'bilingual'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                langMode === 'bilingual'
                  ? 'bg-[#167C73] text-white'
                  : 'text-[#5A6570] hover:text-[#1C1E21]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>EN + हिन्दी</span>
            </button>
          </div>

          {/* Virtual GATE Scientific Calculator Button */}
          <button
            type="button"
            onClick={() => setCalcOpen((o) => !o)}
            aria-pressed={calcOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              calcOpen
                ? 'bg-[#EEF7F6] border-[#167C73] text-[#167C73]'
                : 'border-[#DCE5E4] hover:border-[#167C73] text-[#1C1E21]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Calculator</span>
          </button>

          {/* Timer */}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-mono-tabular font-semibold ${
              config.mode === 'exam' && secondsLeft <= 120
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                : 'bg-[#EEF7F6] border-[#C5E2DF] text-[#0F625A]'
            }`}
            aria-live="off"
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {config.mode === 'exam' ? 'Time Left ' : 'Elapsed '}
              {formatTimer(secondsLeft)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE5E4] hover:border-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Test</span>
          </button>
        </div>
      </section>

      {/* Live Proctoring Notice (only if student switched tabs during Timed CBT Exam) */}
      {proctorAlertVisible && config.mode === 'exam' && (
        <div
          role="alert"
          className="mb-5 px-4 py-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#D97706]" />
            <span>
              Focus-switch detected ({tabSwitchCount} time{tabSwitchCount === 1 ? '' : 's'}). Tab
              switches during Timed CBT Exams are logged on your ClassTurn ERP integrity report.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setProctorAlertVisible(false)}
            className="font-semibold underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {reportSubmittedNotice && (
        <div
          role="status"
          className="mb-5 px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]"
        >
          {reportSubmittedNotice}
        </div>
      )}

      {/* Two-Zone NTA / ClassTurn CBT Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 columns: Active Question Stage */}
        <section
          aria-label="Current question"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden"
        >
          {/* Question Header Strip: Format, Subject, Topic, Bloom's, PYQ, Per-Q Timer, Report & Bookmark */}
          {(() => {
            const blooms = classifyQuestionBlooms(currentQuestion);
            const pyq = getQuestionPyqInfo(currentQuestion);
            const tierColor =
              blooms.difficultyTier === 'Easy'
                ? 'text-[#059669]'
                : blooms.difficultyTier === 'Hard'
                ? 'text-[#B91C1C]'
                : 'text-[#B45309]';

            return (
              <div className="px-5 sm:px-6 py-4 bg-[#F8FAFB] border-b border-[#E2E8EA] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6570] tabular-nums">
                    <span className="font-display font-bold text-sm text-[#167C73]">
                      Question {currentIndex + 1} of {config.questions.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1C1E21]">
                      {formatQuestionFormatLabel(qFormat)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1C1E21]">{currentQuestion.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.topic}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6570] tabular-nums">
                    <span className={`font-semibold ${tierColor}`}>{blooms.shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        pyq.askedPreviously ? 'font-semibold text-[#167C73]' : 'text-[#5A6570]'
                      }
                    >
                      {formatPyqLabel(pyq)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#1C1E21]">
                      Time on Q: {formatTimer(currentQuestionSeconds)}
                    </span>
                    {currentQuestion.blindVerified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F0F2F5] border border-[#CED0D4] text-[11px] font-semibold text-[#167C73]">
                          ✓ Blind-Verified
                        </span>
                      </>
                    )}
                    {currentQuestion.chapterTitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#65676B]">
                          {currentQuestion.chapterTitle}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE5E4] bg-white hover:border-[#D97706] hover:text-[#B45309] text-xs font-semibold text-[#5A6570] transition-colors whitespace-nowrap"
                  >
                    <MessageSquareWarning className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(currentQuestion.id)}
                    aria-pressed={isBookmarked}
                    aria-label={
                      isBookmarked ? 'Remove question bookmark' : 'Bookmark question for revision'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                      isBookmarked
                        ? 'bg-[#EEF7F6] border-[#167C73] text-[#167C73]'
                        : 'bg-white border-[#DCE5E4] text-[#5A6570] hover:text-[#1C1E21]'
                    }`}
                  >
                    {isBookmarked ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Question Body & Format-Specific Controls */}
          <div className="p-5 sm:p-7">
            {isPaused ? (
              <div className="py-16 text-center">
                <p className="font-display font-bold text-xl text-[#1C1E21] mb-2">
                  Test Timer Paused
                </p>
                <p className="text-sm text-[#5A6570] mb-6">
                  Question content is hidden while paused so per-question timing stays accurate.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold"
                >
                  Resume Test
                </button>
              </div>
            ) : (
              <>
                {/* Linked Passage / DI Data Table / Code Tracing Block */}
                {currentQuestion.passage && (
                  <div className="mb-5 p-4 sm:p-5 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4] space-y-3">
                    <p className="text-xs font-bold text-[#167C73]">
                      {currentQuestion.passage.title}
                    </p>
                    {currentQuestion.passage.body.includes('\n') ? (
                      <pre className="p-3.5 rounded-lg bg-white border border-[#E2E8EA] font-mono-tabular text-xs sm:text-sm text-[#1C1E21] overflow-x-auto leading-relaxed">
                        {currentQuestion.passage.body}
                      </pre>
                    ) : (
                      <p className="text-sm text-[#1C1E21] leading-relaxed">
                        {currentQuestion.passage.body}
                      </p>
                    )}

                    {langMode === 'bilingual' && currentQuestion.bilingualHi?.passageBody && (
                      <p className="text-sm text-[#0F625A] leading-relaxed pt-2 border-t border-[#E2E8EA]">
                        {currentQuestion.bilingualHi.passageBody}
                      </p>
                    )}

                    {currentQuestion.passage.tableHeaders && currentQuestion.passage.tableRows && (
                      <div className="overflow-x-auto rounded-lg border border-[#DCE5E4] bg-white">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums">
                          <thead>
                            <tr className="bg-[#EEF7F6] border-b border-[#DCE5E4] text-[#0F625A] font-semibold">
                              {currentQuestion.passage.tableHeaders.map((h) => (
                                <th key={h} className="py-2.5 px-3.5">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF2F3]">
                            {currentQuestion.passage.tableRows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[#F8FAFB]">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`py-2 px-3.5 ${
                                      cIdx === 0
                                        ? 'font-semibold text-[#1C1E21]'
                                        : 'font-mono-tabular text-[#1C1E21]'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Assertion & Reason Block */}
                {currentQuestion.assertionReason && (
                  <div className="mb-5 p-4 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4] space-y-2.5 text-sm">
                    <p className="text-[#1C1E21] leading-relaxed">
                      <strong className="text-[#167C73]">Assertion (A): </strong>
                      {currentQuestion.assertionReason.assertion}
                    </p>
                    <p className="text-[#1C1E21] leading-relaxed pt-2 border-t border-[#E2E8EA]">
                      <strong className="text-[#167C73]">Reason (R): </strong>
                      {currentQuestion.assertionReason.reason}
                    </p>
                  </div>
                )}

                {/* Match-the-Following Two-Column Table */}
                {currentQuestion.matchPairs && (
                  <div className="mb-5 overflow-x-auto rounded-xl border border-[#DCE5E4] bg-white">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F8FAFB] border-b border-[#DCE5E4] text-xs font-bold text-[#167C73]">
                          <th className="py-2.5 px-4 w-1/2">
                            {currentQuestion.matchPairs.leftTitle}
                          </th>
                          <th className="py-2.5 px-4 w-1/2 border-l border-[#E2E8EA]">
                            {currentQuestion.matchPairs.rightTitle}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF2F3] text-xs sm:text-sm text-[#1C1E21]">
                        {currentQuestion.matchPairs.leftItems.map((leftItem, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-4 font-medium">{leftItem}</td>
                            <td className="py-2.5 px-4 border-l border-[#E2E8EA]">
                              {currentQuestion.matchPairs?.rightItems[idx] ?? ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Main Question Stem (+ Optional Hindi Translation) */}
                <h2 className="font-display font-semibold text-lg sm:text-[19px] text-[#1C1E21] leading-relaxed mb-3">
                  {currentQuestion.question}
                </h2>

                {langMode === 'bilingual' && (
                  <div className="mb-5 p-3.5 rounded-xl bg-[#EEF7F6]/65 border border-[#C5E2DF]">
                    {currentQuestion.bilingualHi ? (
                      <p className="text-sm sm:text-[15px] text-[#0F625A] leading-relaxed">
                        <span className="font-bold mr-1.5">हिन्दी:</span>
                        {currentQuestion.bilingualHi.question}
                      </p>
                    ) : (
                      <p className="text-xs text-[#5A6570]">
                        हिन्दी अनुवाद इस प्रश्न के लिए निर्माणाधीन है — English stem shown above.
                        (Full bilingual Hindi text is live on all Multi-Format Pro CBT items.)
                      </p>
                    )}
                  </div>
                )}

                {currentQuestion.questionMedia && (
                  <div className="mb-6">
                    <McqVisualMedia media={currentQuestion.questionMedia} />
                  </div>
                )}

                {/* FORMAT A: NAT (Numerical Answer Type — JEE Main / GATE) */}
                {qFormat === 'nat' && (
                  <div className="space-y-4">
                    <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4]">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <label
                          htmlFor="nat-answer-input"
                          className="text-xs font-bold text-[#167C73]"
                        >
                          Numerical Answer Input (NAT · 0 Negative Marking)
                        </label>
                        {currentQuestion.numericalAnswer?.unit && (
                          <span className="text-xs font-mono-tabular text-[#5A6570]">
                            Unit: {currentQuestion.numericalAnswer.unit}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          id="nat-answer-input"
                          type="text"
                          inputMode="decimal"
                          value={currentResponse.numericalValue ?? ''}
                          onChange={(e) => updateNumericalValue(e.target.value)}
                          placeholder="Type numeric value (e.g., 10 or 400)"
                          className="flex-1 min-w-[200px] px-4 py-3 rounded-xl border border-[#DCE5E4] bg-white font-mono-tabular text-base font-bold text-[#1C1E21] focus:outline-none focus:border-[#167C73] focus:ring-2 focus:ring-[#167C73]/20"
                        />

                        {config.mode === 'practice' && (
                          <button
                            type="button"
                            disabled={!currentAnswered}
                            onClick={() =>
                              setCheckedPracticeIds((prev) => ({
                                ...prev,
                                [currentQuestion.id]: true,
                              }))
                            }
                            className="px-4 py-3 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Check Numeric Answer
                          </button>
                        )}
                      </div>

                      {/* NTA / GATE Quick On-Screen Numeric Keypad */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '-'].map((digit) => (
                          <button
                            key={digit}
                            type="button"
                            onClick={() =>
                              updateNumericalValue((currentResponse.numericalValue ?? '') + digit)
                            }
                            className="w-10 h-9 rounded-lg border border-[#DCE5E4] bg-white hover:border-[#167C73] font-mono-tabular text-xs font-bold text-[#1C1E21]"
                          >
                            {digit}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateNumericalValue(
                              (currentResponse.numericalValue ?? '').slice(0, -1)
                            )
                          }
                          className="px-3 h-9 rounded-lg border border-[#DCE5E4] bg-white hover:border-[#DC2626] text-xs font-semibold text-[#5A6570]"
                        >
                          Back
                        </button>
                      </div>

                      {showInstantFeedback && currentQuestion.numericalAnswer && (
                        <div
                          className={`mt-4 p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                            currentCorrect
                              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                          }`}
                        >
                          {currentCorrect ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {currentCorrect ? 'Correct!' : 'Incorrect.'} Official Numerical Key:{' '}
                            <strong className="font-mono-tabular">
                              {currentQuestion.numericalAnswer.value}
                              {currentQuestion.numericalAnswer.unit
                                ? ` ${currentQuestion.numericalAnswer.unit}`
                                : ''}
                            </strong>
                            {currentQuestion.numericalAnswer.tolerance
                              ? ` (±${currentQuestion.numericalAnswer.tolerance})`
                              : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* FORMAT B: MSQ (Multi-Select Question — GATE / JEE Advanced) */}
                {qFormat === 'msq' && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#167C73]">
                      Multi-Select Question (MSQ) · Select ALL correct options (exact match
                      required, 0 negative marking)
                    </p>
                    <div role="group" aria-label="Multi-select answer options" className="space-y-3">
                      {currentQuestion.options.map((optText, idx) => {
                        const isSelected = (currentResponse.selectedIndices ?? []).includes(idx);
                        const isCorrectOption = expectedMsqIndices.includes(idx);
                        const hiOpt =
                          langMode === 'bilingual'
                            ? currentQuestion.bilingualHi?.options?.[idx]
                            : undefined;

                        let optionStyle =
                          'border-[#DCE5E4] bg-white hover:border-[#167C73] hover:bg-[#F8FAFB] text-[#1C1E21]';
                        let boxStyle = 'bg-white border-[#CBD6D8] text-transparent';

                        if (showInstantFeedback) {
                          if (isCorrectOption) {
                            optionStyle = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                            boxStyle = 'bg-[#059669] border-[#059669] text-white';
                          } else if (isSelected && !isCorrectOption) {
                            optionStyle = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                            boxStyle = 'bg-[#DC2626] border-[#DC2626] text-white';
                          }
                        } else if (isSelected) {
                          optionStyle = 'border-[#167C73] bg-[#EEF7F6] text-[#0F625A]';
                          boxStyle = 'bg-[#167C73] border-[#167C73] text-white';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            onClick={() => toggleMsqOption(idx)}
                            className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] ${optionStyle}`}
                          >
                            <span
                              className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${boxStyle}`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex-1 space-y-1">
                              <span className="text-sm sm:text-[15px] leading-relaxed block">
                                <strong className="font-mono-tabular mr-1.5">
                                  ({OPTION_LETTERS[idx]})
                                </strong>
                                {optText}
                              </span>
                              {hiOpt && (
                                <span className="text-xs text-[#0F625A] block leading-relaxed">
                                  {hiOpt}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {config.mode === 'practice' && !showInstantFeedback && (
                      <button
                        type="button"
                        disabled={!currentAnswered}
                        onClick={() =>
                          setCheckedPracticeIds((prev) => ({
                            ...prev,
                            [currentQuestion.id]: true,
                          }))
                        }
                        className="mt-2 px-4 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        Check Multi-Select Answer
                      </button>
                    )}
                  </div>
                )}

                {/* FORMAT C: Standard Single-Choice MCQ (including Passage, Assertion-Reason, Match) */}
                {qFormat !== 'nat' &&
                  qFormat !== 'msq' &&
                  (() => {
                    const hasOptionVisuals = Boolean(
                      currentQuestion.optionMedia?.some((m) => m !== null && m !== undefined)
                    );
                    return (
                      <div
                        role="radiogroup"
                        aria-label="Answer options"
                        className={
                          hasOptionVisuals
                            ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5'
                            : 'space-y-3'
                        }
                      >
                        {currentQuestion.options.map((optText, idx) => {
                          const isSelected = currentResponse.selectedIndex === idx;
                          const isCorrectOption = idx === currentQuestion.correctIndex;
                          const optMedia = currentQuestion.optionMedia?.[idx] ?? null;
                          const hiOpt =
                            langMode === 'bilingual'
                              ? currentQuestion.bilingualHi?.options?.[idx]
                              : undefined;

                          let optionStyle =
                            'border-[#DCE5E4] bg-white hover:border-[#167C73] hover:bg-[#F8FAFB] text-[#1C1E21]';
                          let badgeStyle = 'bg-[#F3F6F7] text-[#5A6570] border-[#DCE5E4]';

                          if (showInstantFeedback) {
                            if (isCorrectOption) {
                              optionStyle = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                              badgeStyle = 'bg-[#059669] text-white border-[#059669]';
                            } else if (isSelected && !isCorrectOption) {
                              optionStyle = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                              badgeStyle = 'bg-[#DC2626] text-white border-[#DC2626]';
                            }
                          } else if (isSelected) {
                            optionStyle = 'border-[#167C73] bg-[#EEF7F6] text-[#0F625A]';
                            badgeStyle = 'bg-[#167C73] text-white border-[#167C73]';
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => selectSingleOption(idx)}
                              className={`w-full text-left p-4 rounded-xl border transition-colors flex flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] ${optionStyle}`}
                            >
                              <div className="flex items-start gap-3.5 w-full">
                                <span
                                  className={`w-7 h-7 rounded-lg border text-xs font-mono-tabular font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                                >
                                  {OPTION_LETTERS[idx]}
                                </span>
                                <div className="flex-1 space-y-1">
                                  <span className="text-sm sm:text-[15px] leading-relaxed block">
                                    {optText}
                                  </span>
                                  {hiOpt && (
                                    <span className="text-xs text-[#0F625A] block leading-relaxed">
                                      {hiOpt}
                                    </span>
                                  )}
                                </div>
                                {showInstantFeedback && isCorrectOption && (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] whitespace-nowrap shrink-0 mt-1">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Correct</span>
                                  </span>
                                )}
                                {showInstantFeedback && isSelected && !isCorrectOption && (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] whitespace-nowrap shrink-0 mt-1">
                                    <XCircle className="w-4 h-4" />
                                    <span>Incorrect</span>
                                  </span>
                                )}
                              </div>

                              {optMedia && (
                                <div className="w-full">
                                  <McqVisualMedia media={optMedia} compact />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                {/* Practice Mode Instant Explanation (+ Option-by-Option Rationale + Bilingual Hindi) */}
                {showInstantFeedback && (
                  <div
                    className="mt-6 p-4 sm:p-5 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4] space-y-3"
                    aria-live="polite"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#167C73]">
                        Answer Explanation ·{' '}
                        {qFormat === 'nat'
                          ? `Numerical Key: ${currentQuestion.numericalAnswer?.value ?? ''}`
                          : qFormat === 'msq'
                          ? `Correct Options: ${expectedMsqIndices
                              .map((i) => OPTION_LETTERS[i])
                              .join(', ')}`
                          : `Correct Option (${OPTION_LETTERS[currentQuestion.correctIndex]})`}
                      </span>
                      <span className="text-xs text-[#5A6570]">
                        {classifyQuestionBlooms(currentQuestion).shortLabel}
                      </span>
                    </div>

                    <p className="text-sm text-[#1C1E21] leading-relaxed">
                      {currentQuestion.explanation}
                    </p>

                    {langMode === 'bilingual' && currentQuestion.bilingualHi?.explanation && (
                      <p className="text-sm text-[#0F625A] leading-relaxed pt-2 border-t border-[#E2E8EA]">
                        <strong className="mr-1">हिन्दी व्याख्या:</strong>
                        {currentQuestion.bilingualHi.explanation}
                      </p>
                    )}

                    {/* UWorld / Marrow-style Option-by-Option Breakdown */}
                    {currentQuestion.optionExplanations && (
                      <div className="pt-3 border-t border-[#E2E8EA] space-y-2">
                        <p className="text-xs font-bold text-[#1C1E21]">
                          Why Each Option Is Right or Wrong
                        </p>
                        <ul className="space-y-1.5 text-xs leading-relaxed">
                          {currentQuestion.optionExplanations.map((rationale, idx) => {
                            const isKey =
                              qFormat === 'msq'
                                ? expectedMsqIndices.includes(idx)
                                : idx === currentQuestion.correctIndex;
                            return (
                              <li
                                key={idx}
                                className={isKey ? 'text-[#065F46]' : 'text-[#5A6570]'}
                              >
                                <strong className="font-mono-tabular mr-1.5">
                                  ({OPTION_LETTERS[idx]})
                                </strong>
                                {rationale}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {currentQuestion.explanationMedia && (
                      <div className="mt-3">
                        <McqVisualMedia media={currentQuestion.explanationMedia} />
                      </div>
                    )}

                    {currentQuestion.verifiedEvidenceQuote && (
                      <div className="pt-2.5 border-t border-[#E4E6EB] text-xs text-[#65676B]">
                        <strong className="text-[#167C73] mr-1">✓ Verified Evidence Citation:</strong>
                        <span>&ldquo;{currentQuestion.verifiedEvidenceQuote}&rdquo;</span>
                      </div>
                    )}
                  </div>
                )}

                <p className="mt-6 text-xs text-[#7C8994]">
                  Content License: {formatPublicLicenseLabel(currentQuestion.license)}
                </p>
              </>
            )}
          </div>

          {/* Question Action Footer */}
          <div className="px-5 sm:px-6 py-4 bg-[#F8FAFB] border-t border-[#E2E8EA] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMarkForReviewAndNext}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  currentResponse.markedForReview
                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                    : 'bg-white border-[#DCE5E4] text-[#1C1E21] hover:border-[#D97706]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>
                  {currentResponse.markedForReview ? 'Unmark Review' : 'Mark for Review & Next'}
                </span>
              </button>

              <button
                type="button"
                onClick={clearResponse}
                disabled={!currentAnswered}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5E4] bg-white hover:bg-[#F3F6F7] disabled:opacity-40 text-xs font-semibold text-[#5A6570] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Response</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => goToQuestion(currentIndex - 1)}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-[#DCE5E4] bg-white hover:border-[#167C73] disabled:opacity-40 text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < config.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToQuestion(currentIndex + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span>Save &amp; Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Finish &amp; Submit</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right 4 columns: CBT Question Palette */}
        <aside
          aria-label="Question navigation palette"
          className="lg:col-span-4 bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-[#1C1E21]">Question Palette</h2>
            <span className="text-xs font-mono-tabular text-[#5A6570]">
              {paletteSummary.answered + paletteSummary.answeredAndMarked}/{config.questions.length}{' '}
              Answered
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 mb-6">
            {config.questions.map((q, idx) => {
              const r = responses[q.id];
              const isCurrent = idx === currentIndex;
              const answered = isResponseAnswered(q, r);
              let statusClass = 'bg-[#F8FAFB] border-[#DCE5E4] text-[#5A6570]';
              let statusLabel = 'Not Visited';

              if (answered && r?.markedForReview) {
                statusClass = 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]';
                statusLabel = 'Answered and Marked for Review';
              } else if (answered) {
                statusClass = 'bg-[#167C73] border-[#167C73] text-white';
                statusLabel = 'Answered';
              } else if (r?.markedForReview) {
                statusClass = 'bg-[#FFFBEB] border-[#D97706] text-[#B45309]';
                statusLabel = 'Marked for Review';
              } else if (r?.visited) {
                statusClass = 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]';
                statusLabel = 'Visited, Not Answered';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  aria-label={`Question ${idx + 1}: ${statusLabel}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`h-10 rounded-lg border font-mono-tabular text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] ${statusClass} ${
                    isCurrent ? 'ring-2 ring-offset-1 ring-[#1C1E21]' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Dual-coded Legend */}
          <div className="border-t border-[#EEF2F3] pt-4 space-y-2 text-xs text-[#5A6570] tabular-nums">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-[#167C73] inline-block" aria-hidden="true" />
                <span>Answered</span>
              </span>
              <span className="font-semibold text-[#1C1E21]">{paletteSummary.answered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded bg-[#FEF2F2] border border-[#FCA5A5] inline-block"
                  aria-hidden="true"
                />
                <span>Not Answered</span>
              </span>
              <span className="font-semibold text-[#1C1E21]">{paletteSummary.notAnswered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded bg-[#FEF3C7] border border-[#D97706] inline-block"
                  aria-hidden="true"
                />
                <span>Marked for Review</span>
              </span>
              <span className="font-semibold text-[#1C1E21]">
                {paletteSummary.markedOnly + paletteSummary.answeredAndMarked}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded bg-[#F8FAFB] border border-[#DCE5E4] inline-block"
                  aria-hidden="true"
                />
                <span>Not Visited</span>
              </span>
              <span className="font-semibold text-[#1C1E21]">{paletteSummary.notVisited}</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EEF2F3] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExitTest}
              className="text-xs font-medium text-[#5A6570] hover:text-[#B91C1C] transition-colors"
            >
              Exit Test
            </button>
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors"
            >
              Submit Paper
            </button>
          </div>
        </aside>
      </div>

      {/* Virtual GATE Scientific Calculator Floating Drawer */}
      <ScientificCalculatorDrawer
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        onInsertValue={qFormat === 'nat' ? (val) => updateNumericalValue(val) : undefined}
      />

      {/* Report Question Issue Modal */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-issue-title"
          className="fixed inset-0 z-50 bg-[#1C1E21]/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#DCE5E4] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2
                id="report-issue-title"
                className="font-display font-bold text-lg text-[#1C1E21] inline-flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                <span>Report Question Issue</span>
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report modal"
                className="w-8 h-8 rounded-lg border border-[#DCE5E4] flex items-center justify-center text-[#5A6570]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5A6570] mb-4">
              Flagged items are routed directly to ClassTurn ERP Faculty &amp; Mentors for review.
            </p>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="report-reason"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Issue Category
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) =>
                    setReportReason(e.target.value as QuestionIssueReport['reason'])
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                >
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-notes"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Brief Note (Optional)
                </label>
                <textarea
                  id="report-notes"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the error or suggested correction..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5E4] text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DCE5E4] text-xs font-semibold text-[#1C1E21]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitIssueReport}
                className="px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold"
              >
                Submit Report to Faculty
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accessible Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 bg-[#1C1E21]/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#DCE5E4] max-w-md w-full p-6 shadow-xl">
            <h2
              id="submit-dialog-title"
              className="font-display font-bold text-xl text-[#1C1E21] mb-2"
            >
              Submit Test Paper?
            </h2>
            <p className="text-sm text-[#5A6570] mb-5">
              Review your attempt summary before generating your scorecard, per-question time
              analytics, and option-by-option solutions.
            </p>

            <div className="bg-[#F8FAFB] rounded-xl border border-[#E2E8EA] p-4 grid grid-cols-3 gap-3 text-center mb-6 tabular-nums">
              <div>
                <p className="text-xs text-[#5A6570]">Answered</p>
                <p className="font-display font-bold text-lg text-[#167C73]">
                  {paletteSummary.answered + paletteSummary.answeredAndMarked}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A6570]">Unanswered</p>
                <p className="font-display font-bold text-lg text-[#1C1E21]">
                  {paletteSummary.notAnswered +
                    paletteSummary.notVisited +
                    paletteSummary.markedOnly}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A6570]">Marked</p>
                <p className="font-display font-bold text-lg text-[#B45309]">
                  {paletteSummary.markedOnly + paletteSummary.answeredAndMarked}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DCE5E4] text-sm font-semibold text-[#1C1E21] hover:bg-[#F8FAFB]"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmitTest(responses, elapsedSeconds, tabSwitchCount);
                }}
                className="px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold"
              >
                Confirm &amp; View Results
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
