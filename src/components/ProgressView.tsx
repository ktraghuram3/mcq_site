import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { CampusUserAccount, McqQuestion, TestAttemptResult } from '../types/portal';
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
  activeUser: CampusUserAccount | null;
  onOpenLogin: () => void;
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
  activeUser,
  onOpenLogin,
  onPracticeMistakes,
  onViewAttempt,
  onToggleBookmark,
  onClearHistory,
  onGoToCatalog,
  onOpenQBankBuilder,
}: ProgressViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const bookmarkedQuestions = useMemo(
    () => allQuestions.filter((q) => bookmarkedIds.includes(q.id)),
    [allQuestions, bookmarkedIds]
  );

  const profile = useMemo(
    () => computeStudentPerformanceProfile(attempts, allQuestions),
    [attempts, allQuestions]
  );

  const recentTrend = useMemo(() => [...attempts].slice(0, 8).reverse(), [attempts]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            My Progress &amp; Bookmarks
          </h1>
          <p className="text-sm text-[#65676B] mt-1">
            {activeUser ? (
              <span>
                Signed in as <strong className="text-[#1C1E21]">{activeUser.fullName}</strong> (
                {activeUser.code} · {activeUser.role})
              </span>
            ) : (
              <span>
                Guest session.{' '}
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="font-semibold text-[#167C73] hover:underline"
                >
                  Sign in with your ERP account
                </button>{' '}
                to sync progress with Faculty Monitor.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {profile.missedQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeMistakes(profile.missedQuestionIds)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Practice {profile.missedQuestionIds.length} Missed</span>
            </button>
          )}

          {attempts.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CED0D4] hover:border-[#DC2626] text-xs font-semibold text-[#65676B] hover:text-[#DC2626] transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenQBankBuilder}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] hover:text-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Custom Test</span>
          </button>

          <button
            type="button"
            onClick={onGoToCatalog}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Take a Test</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <section
        aria-label="Overall performance summary"
        className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8 tabular-nums"
      >
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-5">
          <p className="text-xs text-[#65676B] mb-1">Tests Completed</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
            {profile.totalTests}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-5">
          <p className="text-xs text-[#65676B] mb-1">Overall Accuracy</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.avgAccuracy}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-5">
          <p className="text-xs text-[#65676B] mb-1">Best Score %</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.bestPercentage}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-5">
          <p className="text-xs text-[#65676B] mb-1">Avg Time / Q</p>
          <p className="font-mono-tabular font-bold text-2xl sm:text-3xl text-[#1C1E21]">
            {profile.avgSecondsPerQuestion}s
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-5 col-span-2 md:col-span-1">
          <p className="text-xs text-[#65676B] mb-1">Bookmarked</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
            {bookmarkedQuestions.length}
          </p>
        </div>
      </section>

      {attempts.length > 0 && (
        <section
          aria-label="Pacing summary"
          className="bg-white rounded-2xl border border-[#CED0D4] px-5 py-4 mb-8 flex flex-wrap items-center justify-between gap-4 text-xs tabular-nums"
        >
          <span className="font-semibold text-[#1C1E21]">
            Pacing across {profile.totalTests} test{profile.totalTests === 1 ? '' : 's'}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#65676B]">
            <span>
              <strong className="text-[#059669]">{profile.totalOptimalAnswers ?? 0}</strong> Optimal
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#B45309]">{profile.totalRushedGuesses ?? 0}</strong> Rushed
              (&lt;10s wrong)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#DC2626]">{profile.totalOvertimeTraps ?? 0}</strong> Overtime
              (&gt;75s)
            </span>
          </div>
        </section>
      )}

      {attempts.length > 0 && (
        <section
          aria-label="Accuracy analytics"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10"
        >
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#CED0D4] p-6">
            <h2 className="font-display font-bold text-base text-[#1C1E21] mb-1">
              Difficulty Breakdown
            </h2>
            <p className="text-xs text-[#65676B] mb-4">Accuracy across Easy, Medium, and Hard.</p>
            <div className="space-y-4 tabular-nums">
              {(profile.bloomsStats ?? []).map((tier) => (
                <div key={tier.tier} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1C1E21]">{tier.tier}</span>
                    <span className="font-mono-tabular font-semibold text-[#167C73]">
                      {tier.attempted > 0 ? `${tier.accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E4E6EB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#167C73]"
                      style={{
                        width: `${tier.attempted > 0 ? Math.min(100, Math.max(4, tier.accuracy)) : 0}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#65676B]">
                    {tier.correct}/{tier.attempted} correct
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#CED0D4] p-6">
            <h2 className="font-display font-bold text-base text-[#1C1E21] mb-4">
              Category Mastery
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
                      <span>{stream.accuracy}%</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E4E6EB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#167C73]"
                      style={{ width: `${Math.min(100, Math.max(4, stream.accuracy))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#65676B] tabular-nums">
                    {stream.attemptsCount} attempt{stream.attemptsCount === 1 ? '' : 's'} ·{' '}
                    {stream.correctAnswers} correct
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#CED0D4] p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-display font-bold text-base text-[#1C1E21] mb-1">
                Subjects to Revise
              </h2>
              <p className="text-xs text-[#65676B] mb-3">Ordered by lowest accuracy first.</p>
              <div className="space-y-2.5 tabular-nums">
                {profile.subjectStats.slice(0, 5).map((sub) => (
                  <div key={sub.subject} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#1C1E21] truncate">{sub.subject}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#65676B]">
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

            <div className="pt-4 border-t border-[#E4E6EB]">
              <p className="text-xs font-semibold text-[#1C1E21] mb-2">
                Recent Accuracy ({recentTrend.length} test{recentTrend.length === 1 ? '' : 's'})
              </p>
              <div className="flex items-end gap-2 h-20">
                {recentTrend.map((att, idx) => (
                  <div
                    key={att.id}
                    className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <span className="text-[10px] font-mono-tabular text-[#65676B]">
                      {Math.round(att.accuracy)}%
                    </span>
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-[#167C73]"
                      style={{ height: `${Math.max(12, Math.round(att.accuracy))}%` }}
                      title={`${att.examName}: ${att.accuracy}%`}
                    />
                    <span className="text-[10px] font-mono-tabular text-[#65676B]">T{idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="attempts-heading" className="mb-10">
        <h2 id="attempts-heading" className="font-display font-bold text-xl text-[#1C1E21] mb-4">
          Completed Tests
        </h2>

        {attempts.length === 0 ? (
          <div className="bg-[#F7F8FA] rounded-2xl border border-dashed border-[#CED0D4] p-10 text-center">
            <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
              No completed tests yet
            </p>
            <p className="text-sm text-[#65676B] mb-5">
              Complete a practice session or mock test to see your scores and review solutions here.
            </p>
            <button
              type="button"
              onClick={onGoToCatalog}
              className="px-4 py-2.5 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold"
            >
              Browse Question Bank
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#CED0D4] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E4E6EB] text-xs font-semibold text-[#65676B]">
                  <th className="py-3.5 px-5">Test</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4">Score</th>
                  <th className="py-3.5 px-4">Accuracy</th>
                  <th className="py-3.5 px-4">Time</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB] tabular-nums">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-[#F7F8FA]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-[#1C1E21]">{att.examName}</p>
                      <p className="text-xs text-[#65676B]">
                        {new Date(att.completedAt).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#65676B]">
                      {att.mode === 'exam' ? 'Mock Test' : 'Practice'}
                    </td>
                    <td className="py-4 px-4 font-mono-tabular font-semibold text-[#167C73]">
                      {att.score} / {att.maxScore}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#1C1E21]">{att.accuracy}%</td>
                    <td className="py-4 px-4 font-mono-tabular text-xs text-[#65676B]">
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

      <section aria-labelledby="bookmarks-heading">
        <h2 id="bookmarks-heading" className="font-display font-bold text-xl text-[#1C1E21] mb-4">
          Bookmarked Questions
        </h2>

        {bookmarkedQuestions.length === 0 ? (
          <div className="bg-[#F7F8FA] rounded-2xl border border-dashed border-[#CED0D4] p-8 text-center text-sm text-[#65676B]">
            Bookmark tricky questions during a test or review to keep them here for quick revision.
          </div>
        ) : (
          <div className="space-y-4">
            {bookmarkedQuestions.map((q) => {
              const revealed = Boolean(revealedIds[q.id]);
              const blooms = classifyQuestionBlooms(q);
              const pyq = getQuestionPyqInfo(q);
              const pyqLabel = formatPyqLabel(pyq);

              return (
                <article
                  key={q.id}
                  className="bg-white rounded-2xl border border-[#CED0D4] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#65676B] mb-2">
                    <span>
                      <strong className="text-[#167C73]">{q.subject}</strong> · {q.topic} ·{' '}
                      {blooms.difficultyTier}
                      {pyqLabel ? ` · ${pyqLabel}` : ''}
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CED0D4] hover:border-[#167C73] text-xs font-semibold text-[#1C1E21]"
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{revealed ? 'Hide Answer' : 'Reveal Answer & Explanation'}</span>
                  </button>

                  {revealed && (
                    <div className="mt-3 p-4 rounded-xl bg-[#F7F8FA] border border-[#CED0D4] text-sm text-[#1C1E21]">
                      <p className="font-semibold text-[#167C73] mb-1">
                        {getQuestionFormat(q) === 'nat' && q.numericalAnswer
                          ? `Correct Answer: ${q.numericalAnswer.value}${
                              q.numericalAnswer.unit ? ` ${q.numericalAnswer.unit}` : ''
                            }`
                          : getQuestionFormat(q) === 'msq' && q.correctIndices
                          ? `Correct Options: ${q.correctIndices
                              .map((i) => `(${OPTION_LETTERS[i]}) ${q.options[i]}`)
                              .join(' · ')}`
                          : `Correct Answer: (${OPTION_LETTERS[q.correctIndex]}) ${
                              q.options[q.correctIndex]
                            }`}
                      </p>
                      <p className="text-xs text-[#65676B] mb-1.5">
                        {formatQuestionFormatLabel(getQuestionFormat(q))}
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
