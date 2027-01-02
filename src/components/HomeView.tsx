import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type {
  AssignedMcqTest,
  CampusUserAccount,
  McqQuestion,
  PortalTab,
  TestAttemptResult,
  TestMode,
} from '../types/portal';
import { isFacultyRole } from '../utils/campusAuth';
import {
  buildUnitTestSetsForBook,
  type BankBookSummary,
  type ClassturnBankIndex,
  type SubjectUnitGroup,
  type UnitTestSet,
} from '../utils/classturnBankLoader';

interface HomeViewProps {
  totalQuestions: number;
  allQuestions: McqQuestion[];
  completedAttemptsCount: number;
  isLoadingBank: boolean;
  activeUser: CampusUserAccount | null;
  studentAttempts: TestAttemptResult[];
  assignedTests: AssignedMcqTest[];
  preparedBankIndex: ClassturnBankIndex | null;
  onStartPreparedBook: (book: BankBookSummary, mode: TestMode) => void;
  onStartUnitTestSet: (
    book: BankBookSummary,
    unit: SubjectUnitGroup,
    testSet: UnitTestSet,
    mode: TestMode
  ) => void;
  onStartAssignedTest: (assignment: AssignedMcqTest) => void;
  onNavigate: (tab: PortalTab) => void;
  onOpenQBankBuilder: () => void;
  onStartQuickMixedTest: () => void;
  onBrowseBookInCatalog: (book: BankBookSummary) => void;
}

const DEFAULT_VISIBLE_UNITS = 4;

export function HomeView({
  totalQuestions,
  allQuestions,
  completedAttemptsCount,
  isLoadingBank,
  activeUser,
  studentAttempts,
  assignedTests,
  preparedBankIndex,
  onStartPreparedBook,
  onStartUnitTestSet,
  onStartAssignedTest,
  onNavigate,
  onOpenQBankBuilder,
  onStartQuickMixedTest,
  onBrowseBookInCatalog,
}: HomeViewProps) {
  const [expandedBooks, setExpandedBooks] = useState<Record<string, boolean>>({});
  const [bookModes, setBookModes] = useState<Record<string, TestMode>>({});

  const books = useMemo(() => preparedBankIndex?.books ?? [], [preparedBankIndex]);

  const unitGroupsBySubject = useMemo(() => {
    const out: Record<string, SubjectUnitGroup[]> = {};
    for (const book of books) {
      const bookQs = allQuestions.filter((q) =>
        q.examId.startsWith(`ct-bank-${book.subjectId}-`)
      );
      out[book.subjectId] = buildUnitTestSetsForBook(book, bookQs, 20);
    }
    return out;
  }, [books, allQuestions]);

  const { totalActiveUnits, totalTestSets } = useMemo(() => {
    let units = 0;
    let sets = 0;
    for (const book of books) {
      const list = unitGroupsBySubject[book.subjectId] ?? [];
      units += list.length;
      for (const u of list) sets += u.sets.length;
    }
    return { totalActiveUnits: units, totalTestSets: sets };
  }, [books, unitGroupsBySubject]);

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
            Subject and unit-wise 20-MCQ test sets with Hindi support and detailed solutions.
          </p>
          {books.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#1C1E21] tabular-nums">
              <span>
                {books.length} Subject{books.length === 1 ? '' : 's'}
              </span>
              <span className="text-[#CED0D4]" aria-hidden="true">·</span>
              <span>
                {totalActiveUnits} Unit{totalActiveUnits === 1 ? '' : 's'}
              </span>
              <span className="text-[#CED0D4]" aria-hidden="true">·</span>
              <span>
                {totalTestSets} Test Set{totalTestSets === 1 ? '' : 's'}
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
            Please refresh the page in a moment to view available subjects and unit tests.
          </p>
        </div>
      ) : (
        <section aria-label="Available subjects, units, and 20-MCQ test sets">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {books.map((book) => {
              const units = unitGroupsBySubject[book.subjectId] ?? [];
              const bookSetsCount = units.reduce((sum, u) => sum + u.sets.length, 0);
              const isExpanded = Boolean(expandedBooks[book.subjectId]);
              const visibleUnits = isExpanded
                ? units
                : units.slice(0, DEFAULT_VISIBLE_UNITS);
              const hiddenCount = Math.max(0, units.length - DEFAULT_VISIBLE_UNITS);
              const selectedMode: TestMode = bookModes[book.subjectId] ?? 'practice';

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
                      <div className="flex items-center gap-2">
                        <div
                          role="group"
                          aria-label={`Test mode for ${book.title}`}
                          className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F2F5] border border-[#E4E6EB]"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setBookModes((prev) => ({ ...prev, [book.subjectId]: 'practice' }))
                            }
                            aria-pressed={selectedMode === 'practice'}
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                              selectedMode === 'practice'
                                ? 'bg-[#167C73] text-white'
                                : 'text-[#65676B] hover:text-[#1C1E21]'
                            }`}
                          >
                            Practice
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setBookModes((prev) => ({ ...prev, [book.subjectId]: 'exam' }))
                            }
                            aria-pressed={selectedMode === 'exam'}
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                              selectedMode === 'exam'
                                ? 'bg-[#167C73] text-white'
                                : 'text-[#65676B] hover:text-[#1C1E21]'
                            }`}
                          >
                            Timed Mock
                          </button>
                        </div>
                        <span className="text-[11px] font-semibold text-[#65676B] tabular-nums">
                          {book.markingScheme.label}
                        </span>
                      </div>
                    </div>

                    <h2 className="font-display font-bold text-xl text-[#1C1E21] mb-1">
                      {book.title}
                    </h2>
                    <p className="text-xs text-[#65676B] mb-4 tabular-nums">
                      {book.totalQuestions} Questions · {units.length}{' '}
                      {units.length === 1 ? 'Unit' : 'Units'} · {bookSetsCount} Tests · EN + हिन्दी
                    </p>

                    {units.length > 0 && (
                      <div className="space-y-2.5">
                        {visibleUnits.map((unit) => (
                          <div
                            key={unit.unitSlug}
                            className="rounded-xl border border-[#E4E6EB] bg-[#F7F8FA] p-3"
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h3 className="text-xs sm:text-[13px] font-bold text-[#1C1E21] leading-snug">
                                {unit.unitName}
                              </h3>
                              <span className="text-[11px] font-medium text-[#65676B] tabular-nums whitespace-nowrap shrink-0">
                                {unit.totalQuestions} Qs · {unit.sets.length}{' '}
                                {unit.sets.length === 1 ? 'Test' : 'Tests'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {unit.sets.map((testSet) => (
                                <button
                                  key={testSet.id}
                                  type="button"
                                  onClick={() =>
                                    onStartUnitTestSet(book, unit, testSet, selectedMode)
                                  }
                                  title={`${book.title} · ${unit.unitName} — ${testSet.label} (${selectedMode === 'exam' ? 'Timed Mock' : 'Practice'})`}
                                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#167C73] hover:text-white hover:border-[#167C73] border border-[#CED0D4] text-xs font-medium text-[#1C1E21] transition-colors tabular-nums whitespace-nowrap"
                                >
                                  <span>Test {testSet.setNumber}</span>
                                  <span className="opacity-70 ml-1">({testSet.questions.length})</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}

                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(book.subjectId)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#167C73] hover:bg-[#F0F2F5] transition-colors"
                          >
                            {isExpanded ? 'Show fewer units' : `+${hiddenCount} more unit${hiddenCount === 1 ? '' : 's'}`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#E4E6EB]">
                    <button
                      type="button"
                      onClick={() => onBrowseBookInCatalog(book)}
                      className="flex-1 min-w-[140px] py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Browse All Units &amp; Tests
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartPreparedBook(book, 'exam')}
                      className="flex-1 min-w-[140px] py-2.5 px-4 rounded-lg border border-[#167C73] bg-white text-[#167C73] hover:bg-[#F0F2F5] text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Quick 20-MCQ Mock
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
