import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Send,
  SlidersHorizontal,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type {
  ErpStudentContext,
  McqQuestion,
  TestAttemptResult,
} from '../types/portal';
import {
  computeStudentPerformanceProfile,
  formatQuestionFormatLabel,
  formatTimer,
  getQuestionFormat,
} from '../utils/examEngine';
import {
  classifyQuestionBlooms,
  formatPyqLabel,
  getQuestionPyqInfo,
} from '../utils/bloomsTaxonomy';
import { McqVisualMedia } from './McqVisualMedia';

interface ProgressViewProps {
  attempts: TestAttemptResult[];
  allQuestions: McqQuestion[];
  bookmarkedIds: string[];
  erpStudent: ErpStudentContext;
  onSyncReportToErp: () => Promise<{ ok: boolean; statusText: string }>;
  onOpenErpHub: () => void;
  onPracticeMistakes: (missedQuestionIds: string[]) => void;
  onViewAttempt: (attempt: TestAttemptResult) => void;
  onToggleBookmark: (questionId: string) => void;
  onClearHistory: () => void;
  onGoToCatalog: () => void;
  onOpenQBankBuilder: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ProgressView({
  attempts,
  allQuestions,
  bookmarkedIds,
  erpStudent,
  onSyncReportToErp,
  onOpenErpHub,
  onPracticeMistakes,
  onViewAttempt,
  onToggleBookmark,
  onClearHistory,
  onGoToCatalog,
  onOpenQBankBuilder,
}: ProgressViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [isSyncingErp, setIsSyncingErp] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const bookmarkedQuestions = useMemo(
    () => allQuestions.filter((q) => bookmarkedIds.includes(q.id)),
    [allQuestions, bookmarkedIds]
  );

  const profile = useMemo(
    () => computeStudentPerformanceProfile(attempts, allQuestions),
    [attempts, allQuestions]
  );

  const recentTrend = useMemo(() => [...attempts].slice(0, 8).reverse(), [attempts]);

  const handleSyncToErp = async () => {
    setIsSyncingErp(true);
    setSyncFeedback(null);
    try {
      const res = await onSyncReportToErp();
      setSyncFeedback({ ok: res.ok, message: res.statusText });
    } finally {
      setIsSyncingErp(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-1">
            Student Performance Tracker · Bloom&apos;s Mastery &amp; Revision
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            My Performance, Bloom&apos;s Levels &amp; Bookmarks
          </h1>
          <p className="text-xs text-[#5A6570] mt-1.5 tabular-nums">
            Student: <strong className="text-[#1C1E21]">{erpStudent.studentName}</strong> · Roll{' '}
            {erpStudent.rollNumber} · Batch {erpStudent.batchCode} · Mentor:{' '}
            {erpStudent.mentorName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {profile.missedQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeMistakes(profile.missedQuestionIds)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#167C73] bg-[#EEF7F6] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Practice {profile.missedQuestionIds.length} Missed Questions</span>
            </button>
          )}

          <button
            type="button"
            disabled={isSyncingErp || attempts.length === 0}
            onClick={handleSyncToErp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE5E4] hover:border-[#167C73] disabled:opacity-50 text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            {isSyncingErp ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#167C73]" />
            ) : (
              <Send className="w-3.5 h-3.5 text-[#167C73]" />
            )}
            <span>Sync Report to ClassTurn ERP</span>
          </button>

          {attempts.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE5E4] hover:border-[#DC2626] text-xs font-semibold text-[#5A6570] hover:text-[#DC2626] transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenQBankBuilder}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#167C73] bg-[#EEF7F6] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Custom QBank Builder</span>
          </button>

          <button
            type="button"
            onClick={onGoToCatalog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Take Another Test</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {syncFeedback && (
        <div
          role="status"
          className={`mb-6 p-3.5 rounded-xl border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
            syncFeedback.ok
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              : 'bg-[#EEF7F6] border-[#C5E2DF] text-[#0F625A]'
          }`}
        >
          <span>{syncFeedback.message}</span>
          <button
            type="button"
            onClick={onOpenErpHub}
            className="underline font-semibold whitespace-nowrap"
          >
            View ERP Monitor
          </button>
        </div>
      )}

      {/* 5-KPI Student Performance Strip */}
      <section
        aria-label="Overall student performance"
        className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-9 tabular-nums"
      >
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Tests Completed</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
            {profile.totalTests}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Overall Accuracy</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.avgAccuracy}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Best Score %</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.bestPercentage}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <p className="text-xs text-[#5A6570] mb-1">Avg Speed / Q</p>
          <p className="font-mono-tabular font-bold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.avgSecondsPerQuestion}s
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5 col-span-2 md:col-span-1">
          <p className="text-xs text-[#5A6570] mb-1">Bookmarked Qs</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
            {bookmarkedQuestions.length}
          </p>
        </div>
      </section>

      {/* Behavioral Time Pacing Summary Strip */}
      {attempts.length > 0 && (
        <section
          aria-label="Behavioral time management habits"
          className="bg-white rounded-2xl border border-[#DCE5E4] px-5 py-4 mb-8 flex flex-wrap items-center justify-between gap-4 text-xs tabular-nums"
        >
          <span className="font-semibold text-[#1C1E21]">
            Behavioral Pacing Profile across {profile.totalTests} Test(s)
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#5A6570]">
            <span>
              <strong className="text-[#059669]">{profile.totalOptimalAnswers ?? 0}</strong> Optimal
              Pacing
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#B45309]">{profile.totalRushedGuesses ?? 0}</strong> Rushed
              Guesses (&lt;10s wrong)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#DC2626]">{profile.totalOvertimeTraps ?? 0}</strong> Overtime
              Traps (&gt;75s)
            </span>
          </div>
        </section>
      )}

      {/* Bloom's Cognitive Level Mastery + Exam Stream Mastery + Weakest Subjects */}
      {attempts.length > 0 && (
        <section
          aria-label="Bloom's mastery, stream mastery and subject accuracy analytics"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10"
        >
          {/* Bloom's Taxonomy Cognitive Mastery */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DCE5E4] p-6">
            <h2 className="font-display font-bold text-base text-[#1C1E21] mb-1">
              Bloom&apos;s Difficulty Mastery
            </h2>
            <p className="text-xs text-[#5A6570] mb-4">
              Your cognitive accuracy across Easy, Medium, and Hard tiers.
            </p>
            <div className="space-y-4 tabular-nums">
              {(profile.bloomsStats ?? []).map((tier) => (
                <div key={tier.tier} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1C1E21]">
                      {tier.tier}{' '}
                      <span className="font-normal text-[#5A6570]">· {tier.bloomsLabel}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#167C73]">
                      {tier.attempted > 0 ? `${tier.accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EEF2F3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#167C73]"
                      style={{
                        width: `${tier.attempted > 0 ? Math.min(100, Math.max(4, tier.accuracy)) : 0}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#5A6570]">
                    {tier.correct}/{tier.attempted} correct ({tier.total} seen)
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Exam Stream Mastery */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DCE5E4] p-6">
            <h2 className="font-display font-bold text-base text-[#1C1E21] mb-4">
              Exam Stream Mastery
            </h2>
            <div className="space-y-4">
              {profile.streamMastery.map((stream) => (
                <div key={stream.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-[#1C1E21]">{stream.categoryName}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        stream.status === 'Strong'
                          ? 'text-[#059669]'
                          : stream.status === 'Developing'
                          ? 'text-[#B45309]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {stream.status === 'Strong' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : stream.status === 'Developing' ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {stream.status} ({stream.accuracy}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EEF2F3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#167C73]"
                      style={{ width: `${Math.min(100, Math.max(4, stream.accuracy))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#5A6570] tabular-nums">
                    {stream.attemptsCount} attempt(s) · {stream.correctAnswers} correct
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Weakest Subjects + Recent Accuracy Trend */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DCE5E4] p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-display font-bold text-base text-[#1C1E21] mb-1">
                Weakest Subjects First
              </h2>
              <p className="text-xs text-[#5A6570] mb-3">
                Prioritize revision on the subjects below.
              </p>
              <div className="space-y-2.5 tabular-nums">
                {profile.subjectStats.slice(0, 5).map((sub) => (
                  <div key={sub.subject} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#1C1E21] truncate">{sub.subject}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#5A6570]">
                        {sub.correct}/{sub.attempted}
                      </span>
                      <span
                        className={`font-mono-tabular font-semibold w-12 text-right ${
                          sub.accuracy >= 75
                            ? 'text-[#059669]'
                            : sub.accuracy >= 50
                            ? 'text-[#B45309]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {sub.accuracy}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EEF2F3]">
              <p className="text-xs font-semibold text-[#1C1E21] mb-2">
                Recent Accuracy Trend ({recentTrend.length} test(s))
              </p>
              <div className="flex items-end gap-2 h-20">
                {recentTrend.map((att, idx) => (
                  <div
                    key={att.id}
                    className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <span className="text-[10px] font-mono-tabular text-[#5A6570]">
                      {Math.round(att.accuracy)}%
                    </span>
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-[#167C73]"
                      style={{ height: `${Math.max(12, Math.round(att.accuracy))}%` }}
                      title={`${att.examName}: ${att.accuracy}% accuracy`}
                    />
                    <span className="text-[10px] font-mono-tabular text-[#7C8994]">T{idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Attempt History Table */}
      <section aria-labelledby="attempts-heading" className="mb-12">
        <h2 id="attempts-heading" className="font-display font-bold text-xl text-[#1C1E21] mb-4">
          Completed Mock Tests
        </h2>

        {attempts.length === 0 ? (
          <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-10 text-center">
            <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
              No completed attempts yet
            </p>
            <p className="text-sm text-[#5A6570] mb-5">
              Submit any mock test or practice paper to track accuracy, Bloom&apos;s cognitive
              mastery, weak subjects, and ClassTurn ERP mentor sync history.
            </p>
            <button
              type="button"
              onClick={onGoToCatalog}
              className="px-4 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold"
            >
              Browse Indian Exam Catalog
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#DCE5E4] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFB] border-b border-[#E2E8EA] text-xs font-semibold text-[#5A6570]">
                  <th className="py-3.5 px-5">Exam Paper</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4">Score</th>
                  <th className="py-3.5 px-4">Accuracy</th>
                  <th className="py-3.5 px-4">Time</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F3] tabular-nums">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-[#F8FAFB]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-[#1C1E21]">{att.examName}</p>
                      <p className="text-xs text-[#5A6570]">
                        {att.categoryName} · {new Date(att.completedAt).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#5A6570]">
                      {att.mode === 'exam' ? 'CBT Exam' : 'Practice'}
                    </td>
                    <td className="py-4 px-4 font-mono-tabular font-semibold text-[#167C73]">
                      {att.score} / {att.maxScore}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#1C1E21]">{att.accuracy}%</td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#5A6570]">
                      {formatTimer(att.durationSeconds)}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onViewAttempt(att)}
                        className="text-xs font-semibold text-[#167C73] hover:underline whitespace-nowrap"
                      >
                        Review Solutions
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bookmarked Questions for Quick Revision */}
      <section aria-labelledby="bookmarks-heading">
        <h2 id="bookmarks-heading" className="font-display font-bold text-xl text-[#1C1E21] mb-4">
          Bookmarked Questions for Revision
        </h2>

        {bookmarkedQuestions.length === 0 ? (
          <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-8 text-center text-sm text-[#5A6570]">
            Bookmark tricky questions during any test or scorecard review to build your personal
            revision notebook here.
          </div>
        ) : (
          <div className="space-y-4">
            {bookmarkedQuestions.map((q) => {
              const revealed = Boolean(revealedIds[q.id]);
              const blooms = classifyQuestionBlooms(q);
              const pyq = getQuestionPyqInfo(q);

              return (
                <article
                  key={q.id}
                  className="bg-white rounded-2xl border border-[#DCE5E4] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6570] mb-2">
                    <span>
                      <strong className="text-[#167C73]">{q.subject}</strong> · {q.topic} ·{' '}
                      {blooms.shortLabel} · {formatPyqLabel(pyq)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#167C73] hover:text-[#B91C1C]"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <h3 className="font-display font-semibold text-base text-[#1C1E21] mb-3">
                    {q.question}
                  </h3>

                  {q.questionMedia && (
                    <div className="mb-3 max-w-xl">
                      <McqVisualMedia media={q.questionMedia} />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5E4] hover:border-[#167C73] text-xs font-semibold text-[#1C1E21]"
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{revealed ? 'Hide Answer' : 'Reveal Answer & Explanation'}</span>
                  </button>

                  {revealed && (
                    <div className="mt-3 p-4 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-sm text-[#1C1E21]">
                      <p className="font-semibold text-[#0F625A] mb-1">
                        {getQuestionFormat(q) === 'nat' && q.numericalAnswer
                          ? `Correct Numerical Key: ${q.numericalAnswer.value}${
                              q.numericalAnswer.unit ? ` ${q.numericalAnswer.unit}` : ''
                            } (±${q.numericalAnswer.tolerance ?? 0.01})`
                          : getQuestionFormat(q) === 'msq' && q.correctIndices
                          ? `Correct Multi-Select Options: ${q.correctIndices
                              .map((i) => `(${OPTION_LETTERS[i]}) ${q.options[i]}`)
                              .join(' · ')}`
                          : `Correct Answer: (${OPTION_LETTERS[q.correctIndex]}) ${
                              q.options[q.correctIndex]
                            }`}
                      </p>
                      <p className="text-xs text-[#5A6570] mb-1.5">
                        Format: {formatQuestionFormatLabel(getQuestionFormat(q))}
                      </p>
                      <p className="text-sm text-[#1C1E21] leading-relaxed">{q.explanation}</p>
                      {q.explanationMedia && (
                        <div className="mt-3 max-w-xl">
                          <McqVisualMedia media={q.explanationMedia} />
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
