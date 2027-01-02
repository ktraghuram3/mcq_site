import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type {
  AssignedMcqTest,
  CampusUserAccount,
  PortalTab,
  TestAttemptResult,
  TestMode,
} from '../types/portal';
import { isFacultyRole } from '../utils/campusAuth';
import {
  cleanChapterTitle,
  type BankBookSummary,
  type ClassturnBankIndex,
} from '../utils/classturnBankLoader';

interface HomeViewProps {
  totalQuestions: number;
  completedAttemptsCount: number;
  isLoadingBank: boolean;
  activeUser: CampusUserAccount | null;
  studentAttempts: TestAttemptResult[];
  assignedTests: AssignedMcqTest[];
  preparedBankIndex: ClassturnBankIndex | null;
  onStartPreparedBook: (book: BankBookSummary, mode: TestMode) => void;
  onStartPreparedChapter: (book: BankBookSummary, chapterCode: string, mode: TestMode) => void;
  onStartAssignedTest: (assignment: AssignedMcqTest) => void;
  onNavigate: (tab: PortalTab) => void;
  onOpenQBankBuilder: () => void;
  onStartQuickMixedTest: () => void;
}

const DEFAULT_VISIBLE_CHAPTERS = 6;

export function HomeView({
  totalQuestions,
  completedAttemptsCount,
  isLoadingBank,
  activeUser,
  studentAttempts,
  assignedTests,
  preparedBankIndex,
  onStartPreparedBook,
  onStartPreparedChapter,
  onStartAssignedTest,
  onNavigate,
  onOpenQBankBuilder,
  onStartQuickMixedTest,
}: HomeViewProps) {
  const [expandedBooks, setExpandedBooks] = useState<Record<string, boolean>>({});

  const books = useMemo(() => preparedBankIndex?.books ?? [], [preparedBankIndex]);

  const totalActiveChapters = useMemo(
    () =>
      books.reduce(
        (sum, b) => sum + b.chapters.filter((ch) => ch.questionCount > 0).length,
        0
      ),
    [books]
  );

  const visibleAssignments = useMemo(() => {
    if (!activeUser || activeUser.role !== 'Student') return [];
    return assignedTests.filter(
      (t) =>
        t.targetDepartment === 'ALL' ||
        activeUser.department.toUpperCase().includes(t.targetDepartment)
    );
  }, [activeUser, assignedTests]);

  const toggleExpand = (subjectId: string) => {
    setExpandedBooks((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Compact Student-First Header Strip */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 mb-6 border-b border-[#E4E6EB]">
        <div className="min-w-0">
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#1C1E21]">
            MCQ Practice &amp; Mock Tests
          </h1>
          <p className="text-sm text-[#65676B] mt-1">
            Chapter-wise practice and timed mock tests with Hindi support and detailed solutions.
          </p>
          {books.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#1C1E21] tabular-nums">
              <span>
                {books.length} Subject{books.length === 1 ? '' : 's'}
              </span>
              <span className="text-[#CED0D4]" aria-hidden="true">·</span>
              <span>
                {totalActiveChapters} Chapter{totalActiveChapters === 1 ? '' : 's'}
              </span>
              <span className="text-[#CED0D4]" aria-hidden="true">·</span>
              <span className="text-[#167C73]">{totalQuestions} Questions</span>
              {completedAttemptsCount > 0 && (
                <>
                  <span className="text-[#CED0D4]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('progress')}
                    className="text-[#167C73] hover:underline"
                  >
                    {completedAttemptsCount} Attempt{completedAttemptsCount === 1 ? '' : 's'} Tracked
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isFacultyRole(activeUser?.role) && (
            <button
              type="button"
              onClick={() => onNavigate('faculty')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Faculty Monitor</span>
            </button>
          )}
          <button
            type="button"
            disabled={totalQuestions === 0}
            onClick={onOpenQBankBuilder}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] hover:text-[#167C73] disabled:opacity-50 text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Custom Test</span>
          </button>
          <button
            type="button"
            disabled={totalQuestions === 0}
            onClick={onStartQuickMixedTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Quick Mock Test</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Assigned by Faculty (only visible to signed-in students with matching assignments) */}
      {visibleAssignments.length > 0 && (
        <section
          aria-label="Tests assigned by faculty"
          className="mb-6 rounded-2xl border border-[#CED0D4] bg-[#F7F8FA] p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#167C73] mb-3">
            <ClipboardList className="w-4 h-4" />
            <span>Assigned by Faculty ({visibleAssignments.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleAssignments.map((asgn) => {
              const doneAttempt = studentAttempts.find(
                (a) => a.assignmentId === asgn.id
              );
              return (
                <div
                  key={asgn.id}
                  className="rounded-xl border border-[#CED0D4] bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#1C1E21] truncate">
                      {asgn.title}
                    </p>
                    <p className="text-xs text-[#65676B] mt-0.5 tabular-nums">
                      {asgn.questionCount} Qs · {asgn.durationMinutes} min ·{' '}
                      {asgn.mode === 'exam' ? 'Timed Mock' : 'Practice'} · By {asgn.assignedByName}
                    </p>
                  </div>
                  {doneAttempt ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] text-xs font-semibold tabular-nums shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        Done ({doneAttempt.score}/{doneAttempt.maxScore})
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartAssignedTest(asgn)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      Start Test
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Subjects & Chapters Directly Above the Fold */}
      {isLoadingBank && books.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#E4E6EB] bg-[#F7F8FA] p-6 h-52 animate-pulse"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CED0D4] bg-[#F7F8FA] p-10 text-center">
          <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
            No subjects are loaded right now
          </p>
          <p className="text-sm text-[#65676B]">
            Please refresh the page in a moment to view available subjects and chapters.
          </p>
        </div>
      ) : (
        <section aria-label="Available subjects and chapters">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {books.map((book) => {
              const activeChapters = book.chapters.filter((ch) => ch.questionCount > 0);
              const isExpanded = Boolean(expandedBooks[book.subjectId]);
              const visibleChapters = isExpanded
                ? activeChapters
                : activeChapters.slice(0, DEFAULT_VISIBLE_CHAPTERS);
              const hiddenCount = Math.max(0, activeChapters.length - DEFAULT_VISIBLE_CHAPTERS);

              return (
                <article
                  key={book.subjectId}
                  className="rounded-2xl border border-[#CED0D4] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.06)] flex flex-col justify-between gap-5 hover:border-[#167C73] transition-colors"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#167C73] uppercase tracking-wide">
                        {book.subject}
                      </span>
                      <span className="text-[11px] font-semibold text-[#65676B] tabular-nums">
                        {book.markingScheme.label}
                      </span>
                    </div>

                    <h2 className="font-display font-bold text-xl text-[#1C1E21] mb-1">
                      {book.title}
                    </h2>
                    <p className="text-xs text-[#65676B] mb-4 tabular-nums">
                      {book.totalQuestions} Questions · {activeChapters.length}{' '}
                      {activeChapters.length === 1 ? 'Chapter' : 'Chapters'} · EN + हिन्दी
                    </p>

                    {activeChapters.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {visibleChapters.map((ch) => {
                          const title = cleanChapterTitle(ch.chapterTitle, ch.chapterCode);
                          const label = ch.chapterNo > 0 ? `Ch ${ch.chapterNo}` : 'Overview';
                          const fullTitle = title ? `${label}: ${title}` : label;
                          return (
                            <button
                              key={ch.chapterCode}
                              type="button"
                              onClick={() =>
                                onStartPreparedChapter(book, ch.chapterCode, 'practice')
                              }
                              title={`${fullTitle} — ${ch.questionCount} questions`}
                              className="px-2.5 py-1 rounded-lg bg-[#F7F8FA] hover:bg-[#167C73] hover:text-white hover:border-[#167C73] border border-[#CED0D4] text-xs font-medium text-[#1C1E21] transition-colors tabular-nums"
                            >
                              <span>{label}</span>
                              <span className="opacity-70 ml-1">({ch.questionCount})</span>
                            </button>
                          );
                        })}

                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(book.subjectId)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#167C73] hover:bg-[#F0F2F5] transition-colors"
                          >
                            {isExpanded ? 'Show less' : `+${hiddenCount} more`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#E4E6EB]">
                    <button
                      type="button"
                      onClick={() => onStartPreparedBook(book, 'practice')}
                      className="flex-1 min-w-[140px] py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Practice Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartPreparedBook(book, 'exam')}
                      className="flex-1 min-w-[140px] py-2.5 px-4 rounded-lg border border-[#167C73] bg-white text-[#167C73] hover:bg-[#F0F2F5] text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Timed Mock Test
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-end">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#167C73] hover:text-[#0F5C54] transition-colors"
            >
              <span>Browse all chapters in Question Bank</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
