import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Languages,
  MinusCircle,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { LanguageDisplayMode, McqQuestion, TestAttemptResult } from '../types/portal';
import {
  classifyQuestionTimeBehavior,
  computeBloomsTierBreakdownMultiFormat,
  computeTimeAnalytics,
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

interface ResultsViewProps {
  result: TestAttemptResult;
  allQuestions: McqQuestion[];
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onRetryTest: () => void;
  onBackToCatalog: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

type SolutionFilter = 'all' | 'correct' | 'wrong' | 'unattempted';

export function ResultsView({
  result,
  allQuestions,
  bookmarkedIds,
  onToggleBookmark,
  onRetryTest,
  onBackToCatalog,
}: ResultsViewProps) {
  const [solutionFilter, setSolutionFilter] = useState<SolutionFilter>('all');
  const [languageMode, setLanguageMode] = useState<LanguageDisplayMode>('en');

  const questionMap = useMemo(() => {
    const map = new Map<string, McqQuestion>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const orderedQuestions = useMemo(
    () =>
      result.questionIds
        .map((id) => questionMap.get(id))
        .filter((q): q is McqQuestion => Boolean(q)),
    [result.questionIds, questionMap]
  );

  const timeAnalytics = useMemo(
    () =>
      result.timeAnalytics ??
      computeTimeAnalytics(
        orderedQuestions,
        result.responses,
        result.accuracy,
        result.percentage,
        result.durationSeconds
      ),
    [result, orderedQuestions]
  );

  const hasBilingualQuestions = useMemo(
    () => orderedQuestions.some((q) => Boolean(q.bilingualHi)),
    [orderedQuestions]
  );

  const filteredQuestions = useMemo(() => {
    return orderedQuestions.filter((q) => {
      const resp = result.responses[q.id];
      const answered = isResponseAnswered(q, resp);
      const correct = isResponseCorrect(q, resp);
      if (solutionFilter === 'all') return true;
      if (solutionFilter === 'unattempted') return !answered;
      if (solutionFilter === 'correct') return answered && correct;
      return answered && !correct;
    });
  }, [orderedQuestions, result.responses, solutionFilter]);

  const tabSwitches = result.tabSwitchCount ?? 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Top Scorecard Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#167C73] mb-1">
            Completed Assessment · {result.categoryName} · {result.branch}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {result.examName} — Scorecard
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DCE5E4] text-sm font-semibold text-[#1C1E21] hover:border-[#167C73] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exam Catalog</span>
          </button>
          <button
            type="button"
            onClick={onRetryTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Paper</span>
          </button>
        </div>
      </div>

      {/* 4-Column Primary Scorecard Metric Strip */}
      <section
        aria-label="Score summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5 tabular-nums"
      >
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Net Score ({result.markingScheme.label})</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
            {result.score}{' '}
            <span className="text-base font-semibold text-[#5A6570]">/ {result.maxScore}</span>
          </p>
          <p className="text-xs text-[#5A6570] mt-1">{result.percentage}% of maximum marks</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Accuracy</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {result.accuracy}%
          </p>
          <p className="text-xs text-[#5A6570] mt-1">
            {result.correct} correct of {result.attempted} attempted
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Question Breakdown</p>
          <p className="font-display font-bold text-lg text-[#1C1E21] mt-1">
            <span className="text-[#059669]">{result.correct} Right</span>
            <span className="mx-1.5 text-[#CBD6D8]">·</span>
            <span className="text-[#DC2626]">{result.wrong} Wrong</span>
          </p>
          <p className="text-xs text-[#5A6570] mt-1">{result.unattempted} unattempted</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Time Taken</p>
          <p className="font-mono-tabular font-bold text-2xl sm:text-3xl text-[#1C1E21]">
            {formatTimer(result.durationSeconds)}
          </p>
          <p className="text-xs text-[#5A6570] mt-1">
            {result.mode === 'exam' ? 'Timed CBT Exam' : 'Practice Mode'}
          </p>
        </div>
      </section>

      {/* Time Behavior Analytics, Estimated Peer Benchmark & CBT Integrity Strip */}
      <section
        aria-label="Behavioral time analytics and peer benchmark"
        className="bg-white rounded-2xl border border-[#DCE5E4] p-5 mb-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 tabular-nums">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EEF7F6] text-[#167C73] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#5A6570]">
                Per-Question Pacing vs Batch Benchmark
              </p>
              <p className="font-mono-tabular font-bold text-lg text-[#1C1E21] mt-0.5">
                {timeAnalytics.avgSecondsPerQuestion}s / Q{' '}
                <span className="text-xs font-normal text-[#5A6570]">
                  (Benchmark: {timeAnalytics.batchBenchmarkSeconds}s)
                </span>
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                <span className="font-semibold text-[#059669]">
                  {timeAnalytics.optimalCount} Optimal
                </span>
                <span className="mx-1.5 text-[#CBD6D8]">·</span>
                <span className="font-semibold text-[#B45309]">
                  {timeAnalytics.rushedCount} Rushed (&lt;10s wrong)
                </span>
                <span className="mx-1.5 text-[#CBD6D8]">·</span>
                <span className="font-semibold text-[#DC2626]">
                  {timeAnalytics.overtimeCount} Overtime Traps
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 md:border-l md:border-[#EEF2F3] md:pl-5">
            <div className="w-9 h-9 rounded-lg bg-[#EEF7F6] text-[#167C73] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#5A6570]">
                Estimated Batch Percentile (Peer Benchmark)
              </p>
              <p className="font-display font-extrabold text-lg text-[#167C73] mt-0.5">
                {timeAnalytics.estimatedPercentile > 0
                  ? `${timeAnalytics.estimatedPercentile}%ile`
                  : '—'}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                Calibrated from net score percentage &amp; accuracy against standard batch norms.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 md:border-l md:border-[#EEF2F3] md:pl-5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                result.mode === 'exam' && tabSwitches > 0
                  ? 'bg-[#FEF2F2] text-[#DC2626]'
                  : 'bg-[#ECFDF5] text-[#059669]'
              }`}
            >
              {result.mode === 'exam' && tabSwitches > 0 ? (
                <ShieldAlert className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#5A6570]">CBT Exam Proctoring Integrity</p>
              <p className="font-display font-bold text-lg text-[#1C1E21] mt-0.5">
                {result.mode === 'exam'
                  ? tabSwitches === 0
                    ? 'Clean Session (0 Switches)'
                    : `${tabSwitches} Tab Switch${tabSwitches === 1 ? '' : 'es'} Logged`
                  : 'Practice Mode (Unproctored)'}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                {result.mode === 'exam'
                  ? 'Window visibility changes during Timed CBT are reported to ClassTurn ERP.'
                  : 'Switch to Timed CBT Exam mode for proctored exam simulation.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Subject-Wise + Bloom's Taxonomy Cognitive Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <section
          aria-labelledby="subject-breakdown-heading"
          className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE5E4] p-6"
        >
          <h2
            id="subject-breakdown-heading"
            className="font-display font-bold text-lg text-[#1C1E21] mb-4"
          >
            Subject-Wise Performance
          </h2>
          <div className="space-y-4">
            {result.subjectBreakdown.map((sub) => (
              <div key={sub.subject} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                  <span className="font-semibold text-[#1C1E21]">{sub.subject}</span>
                  <span className="text-xs text-[#5A6570]">
                    {sub.correct}/{sub.total} Correct · Marks: {sub.marksEarned}/{sub.maxMarks} ·
                    Accuracy: {sub.accuracy}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EEF2F3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#167C73] transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, sub.accuracy))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="blooms-breakdown-heading"
          className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE5E4] p-6"
        >
          <h2
            id="blooms-breakdown-heading"
            className="font-display font-bold text-lg text-[#1C1E21] mb-1"
          >
            Bloom&apos;s Difficulty Mastery
          </h2>
          <p className="text-xs text-[#5A6570] mb-4">
            Cognitive accuracy across Easy, Medium, and Hard tiers.
          </p>
          <div className="space-y-4">
            {(
              result.bloomsBreakdown ??
              computeBloomsTierBreakdownMultiFormat(orderedQuestions, result.responses)
            )
              .filter((b) => b.total > 0)
              .map((tier) => (
                <div key={tier.tier} className="space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1C1E21]">
                      {tier.tier}{' '}
                      <span className="font-normal text-[#5A6570]">· {tier.bloomsLabel}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#167C73]">
                      {tier.correct}/{tier.total} ({tier.accuracy}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EEF2F3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#167C73]"
                      style={{ width: `${Math.min(100, Math.max(0, tier.accuracy))}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>

      {/* Detailed Solution Review */}
      <section aria-labelledby="solutions-heading">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h2 id="solutions-heading" className="font-display font-bold text-xl text-[#1C1E21]">
            Detailed Solution Review
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            {hasBilingualQuestions && (
              <button
                type="button"
                onClick={() => setLanguageMode((m) => (m === 'en' ? 'bilingual' : 'en'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  languageMode === 'bilingual'
                    ? 'border-[#167C73] bg-[#EEF7F6] text-[#0F625A]'
                    : 'border-[#DCE5E4] bg-white text-[#5A6570] hover:text-[#1C1E21]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{languageMode === 'bilingual' ? 'EN + हिन्दी On' : 'Show EN + हिन्दी'}</span>
              </button>
            )}

            <div
              role="group"
              aria-label="Filter solutions by outcome"
              className="inline-flex items-center p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
            >
              {(
                [
                  { id: 'all', label: `All (${result.totalQuestions})` },
                  { id: 'correct', label: `Correct (${result.correct})` },
                  { id: 'wrong', label: `Wrong (${result.wrong})` },
                  { id: 'unattempted', label: `Skipped (${result.unattempted})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSolutionFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    solutionFilter === tab.id
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#5A6570] hover:text-[#1C1E21]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="bg-[#F8FAFB] rounded-2xl border border-[#E2E8EA] p-8 text-center text-sm text-[#5A6570]">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const originalIndex = orderedQuestions.findIndex((item) => item.id === q.id);
              const resp = result.responses[q.id];
              const fmt = getQuestionFormat(q);
              const isAnswered = isResponseAnswered(q, resp);
              const isCorrect = isResponseCorrect(q, resp);
              const isUnattempted = !isAnswered;
              const isBookmarked = bookmarkedIds.includes(q.id);
              const secSpent = resp?.timeSpentSeconds ?? 0;
              const behaviorTag = classifyQuestionTimeBehavior(secSpent, isCorrect, isAnswered);

              const blooms = classifyQuestionBlooms(q);
              const pyq = getQuestionPyqInfo(q);
              const wrongPenaltyForQ =
                fmt === 'nat' || fmt === 'msq' ? 0 : result.markingScheme.wrongPenalty;
              const showHindi = languageMode === 'bilingual' && Boolean(q.bilingualHi);
              const msqCorrectSet = new Set(q.correctIndices ?? [q.correctIndex]);
              const msqUserSet = new Set(resp?.selectedIndices ?? []);

              return (
                <article
                  key={q.id}
                  className="bg-white rounded-2xl border border-[#DCE5E4] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6570] tabular-nums">
                      <span className="font-mono-tabular font-bold text-[#1C1E21]">
                        Q{originalIndex + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1C1E21]">{q.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topic}</span>
                      {fmt !== 'mcq' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#167C73]">
                            {formatQuestionFormatLabel(fmt)}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#167C73]">{blooms.shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatPyqLabel(pyq)}</span>
                      {q.blindVerified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F0F2F5] border border-[#CED0D4] text-[11px] font-semibold text-[#167C73]">
                            ✓ Blind-Verified
                          </span>
                        </>
                      )}
                      {secSpent > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono-tabular font-semibold ${
                              behaviorTag === 'Optimal'
                                ? 'text-[#059669]'
                                : behaviorTag === 'Rushed Guess'
                                ? 'text-[#B45309]'
                                : behaviorTag === 'Overtime Trap'
                                ? 'text-[#DC2626]'
                                : 'text-[#5A6570]'
                            }`}
                          >
                            {secSpent}s ({behaviorTag})
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      {isUnattempted ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#5A6570]">
                          <MinusCircle className="w-3.5 h-3.5" />
                          <span>Unattempted (0)</span>
                        </span>
                      ) : isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Correct (+{result.markingScheme.correctMarks})</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>
                            Wrong ({wrongPenaltyForQ === 0 ? '0' : `-${wrongPenaltyForQ}`})
                          </span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        isBookmarked ? 'text-[#167C73]' : 'text-[#5A6570] hover:text-[#1C1E21]'
                      }`}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                      <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                    </button>
                  </div>

                  {/* Linked Passage / DI Data Table / Code Block */}
                  {q.passage && (
                    <div className="mb-4 p-4 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4] space-y-2.5">
                      <p className="text-xs font-bold text-[#167C73]">{q.passage.title}</p>
                      {q.passage.body.includes('\n') &&
                      (q.passage.body.includes('SELECT ') ||
                        q.passage.body.includes('for (') ||
                        q.passage.body.includes('int ')) ? (
                        <pre className="p-3 rounded-lg bg-white border border-[#E2E8EA] font-mono-tabular text-xs text-[#1C1E21] overflow-x-auto">
                          {q.passage.body}
                        </pre>
                      ) : (
                        <p className="text-sm text-[#1C1E21] leading-relaxed">{q.passage.body}</p>
                      )}
                      {showHindi && q.bilingualHi?.passageBody && (
                        <p className="text-sm text-[#374151] leading-relaxed pt-2 border-t border-[#E2E8EA]">
                          {q.bilingualHi.passageBody}
                        </p>
                      )}
                      {q.passage.tableHeaders && q.passage.tableRows && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs bg-white rounded-lg border border-[#E2E8EA] tabular-nums">
                            <thead>
                              <tr className="bg-[#EEF7F6] text-[#0F625A] border-b border-[#DCE5E4]">
                                {q.passage.tableHeaders.map((h, i) => (
                                  <th key={i} className="py-2 px-3 font-semibold">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2F3]">
                              {q.passage.tableRows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="py-2 px-3 text-[#1C1E21]">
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

                  {/* Assertion-Reason Block */}
                  {q.assertionReason && (
                    <div className="mb-4 p-4 rounded-xl bg-[#F8FAFB] border border-[#DCE5E4] space-y-2 text-sm">
                      <p className="text-[#1C1E21]">
                        <strong className="text-[#167C73]">Assertion (A): </strong>
                        {q.assertionReason.assertion}
                      </p>
                      <p className="text-[#1C1E21]">
                        <strong className="text-[#167C73]">Reason (R): </strong>
                        {q.assertionReason.reason}
                      </p>
                    </div>
                  )}

                  {/* Match-the-Following Table */}
                  {q.matchPairs && (
                    <div className="mb-4 overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs bg-[#F8FAFB] rounded-xl border border-[#DCE5E4]">
                        <thead>
                          <tr className="bg-[#EEF7F6] text-[#0F625A] border-b border-[#DCE5E4]">
                            <th className="py-2 px-3 font-semibold">{q.matchPairs.leftTitle}</th>
                            <th className="py-2 px-3 font-semibold">{q.matchPairs.rightTitle}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2F3]">
                          {q.matchPairs.leftItems.map((leftItem, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-medium text-[#1C1E21]">{leftItem}</td>
                              <td className="py-2 px-3 text-[#1C1E21]">
                                {q.matchPairs?.rightItems[idx] ?? ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <h3 className="font-display font-semibold text-base text-[#1C1E21] leading-relaxed mb-2">
                    {q.question}
                  </h3>

                  {showHindi && q.bilingualHi?.question && (
                    <p className="text-sm text-[#374151] leading-relaxed mb-4">
                      {q.bilingualHi.question}
                    </p>
                  )}

                  {q.questionMedia && (
                    <div className="mb-4 max-w-2xl">
                      <McqVisualMedia media={q.questionMedia} />
                    </div>
                  )}

                  {/* NAT Response Comparison vs Multiple-Choice Options */}
                  {fmt === 'nat' && q.numericalAnswer ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 tabular-nums">
                      <div
                        className={`p-3.5 rounded-xl border text-sm ${
                          isUnattempted
                            ? 'border-[#E2E8EA] bg-[#F8FAFB] text-[#5A6570]'
                            : isCorrect
                            ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                            : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                        }`}
                      >
                        <p className="text-xs font-semibold opacity-80 mb-1">Your Numerical Entry</p>
                        <p className="font-mono-tabular font-bold text-base">
                          {isUnattempted
                            ? 'Not Answered'
                            : `${resp?.numericalValue}${
                                q.numericalAnswer.unit ? ` ${q.numericalAnswer.unit}` : ''
                              }`}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-[#059669] bg-[#ECFDF5] text-[#065F46] text-sm">
                        <p className="text-xs font-semibold opacity-80 mb-1">Official Answer Key</p>
                        <p className="font-mono-tabular font-bold text-base">
                          {q.numericalAnswer.value}
                          {q.numericalAnswer.unit ? ` ${q.numericalAnswer.unit}` : ''}{' '}
                          <span className="text-xs font-normal">
                            (±{q.numericalAnswer.tolerance ?? 0.01} tolerance)
                          </span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                      {q.options.map((opt, idx) => {
                        const isRight =
                          fmt === 'msq' ? msqCorrectSet.has(idx) : idx === q.correctIndex;
                        const isUserPick =
                          fmt === 'msq' ? msqUserSet.has(idx) : idx === (resp?.selectedIndex ?? null);
                        const optMedia = q.optionMedia?.[idx] ?? null;
                        let cls = 'border-[#E2E8EA] bg-white text-[#1C1E21]';
                        if (isRight)
                          cls = 'border-[#059669] bg-[#ECFDF5] text-[#065F46] font-medium';
                        else if (isUserPick)
                          cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-medium';

                        return (
                          <div
                            key={idx}
                            className={`px-3.5 py-2.5 rounded-xl border text-sm space-y-1.5 ${cls}`}
                          >
                            <div>
                              <span className="font-mono-tabular font-bold mr-2">
                                {OPTION_LETTERS[idx]}.
                              </span>
                              <span>{opt}</span>
                              {isRight && (
                                <span className="ml-2 text-xs font-semibold text-[#059669]">
                                  ({isUserPick ? 'Correct · Picked' : 'Correct'})
                                </span>
                              )}
                              {isUserPick && !isRight && (
                                <span className="ml-2 text-xs font-semibold text-[#DC2626]">
                                  (Your Pick)
                                </span>
                              )}
                            </div>
                            {showHindi && q.bilingualHi?.options?.[idx] && (
                              <p className="text-xs opacity-85">{q.bilingualHi.options[idx]}</p>
                            )}
                            {optMedia && <McqVisualMedia media={optMedia} compact />}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Solution + Option-by-Option Rationale */}
                  <div className="bg-[#F8FAFB] rounded-xl border border-[#E2E8EA] p-4 text-sm text-[#1C1E21] space-y-2.5">
                    <div>
                      <p className="text-xs font-bold text-[#167C73] mb-1">Solution Explanation</p>
                      <p className="leading-relaxed">{q.explanation}</p>
                      {showHindi && q.bilingualHi?.explanation && (
                        <p className="leading-relaxed text-[#374151] mt-2 pt-2 border-t border-[#E2E8EA]">
                          {q.bilingualHi.explanation}
                        </p>
                      )}
                    </div>

                    {q.optionExplanations && (
                      <div className="pt-2.5 border-t border-[#E2E8EA]">
                        <p className="text-xs font-bold text-[#167C73] mb-2">
                          Option-by-Option Analysis
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#374151]">
                          {q.optionExplanations.map((note, idx) => (
                            <li key={idx} className="leading-relaxed">
                              <strong className="font-mono-tabular text-[#1C1E21]">
                                ({OPTION_LETTERS[idx]}):{' '}
                              </strong>
                              {note}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {q.explanationMedia && (
                      <div className="pt-2 max-w-2xl">
                        <McqVisualMedia media={q.explanationMedia} />
                      </div>
                    )}

                    {q.verifiedEvidenceQuote && (
                      <div className="pt-2 border-t border-[#E4E6EB] text-xs text-[#65676B]">
                        <strong className="text-[#167C73] mr-1">✓ Verified Evidence Citation:</strong>
                        <span>&ldquo;{q.verifiedEvidenceQuote}&rdquo;</span>
                      </div>
                    )}

                    <p className="text-xs text-[#7C8994]">
                      Content License: {formatPublicLicenseLabel(q.license)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

