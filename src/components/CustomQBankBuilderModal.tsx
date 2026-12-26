import { useMemo, useState } from 'react';
import { ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import type {
  DifficultyTier,
  ExamCategory,
  ExamCategoryId,
  McqQuestion,
  QuestionFormat,
  TestAttemptResult,
  TestMode,
} from '../types/portal';
import {
  classifyQuestionBlooms,
  getQuestionPyqInfo,
  hasQuestionVisualMedia,
} from '../utils/bloomsTaxonomy';
import { getQuestionFormat, isResponseAnswered, isResponseCorrect } from '../utils/examEngine';

interface CustomQBankBuilderModalProps {
  open: boolean;
  onClose: () => void;
  categories: ExamCategory[];
  allQuestions: McqQuestion[];
  attempts: TestAttemptResult[];
  bookmarkedIds: string[];
  onLaunchCustomTest: (
    title: string,
    branchLabel: string,
    questions: McqQuestion[],
    mode: TestMode
  ) => void;
}

type HistoryStatusFilter = 'all' | 'unattempted' | 'incorrect' | 'bookmarked';

export function CustomQBankBuilderModal({
  open,
  onClose,
  categories,
  allQuestions,
  attempts,
  bookmarkedIds,
  onLaunchCustomTest,
}: CustomQBankBuilderModalProps) {
  const [selectedCategories, setSelectedCategories] = useState<ExamCategoryId[]>([]);
  const [historyFilter, setHistoryFilter] = useState<HistoryStatusFilter>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');
  const [bloomsFilter, setBloomsFilter] = useState<'all' | DifficultyTier>('all');
  const [pyqOnly, setPyqOnly] = useState(false);
  const [visualOnly, setVisualOnly] = useState(false);
  const [bilingualOnly, setBilingualOnly] = useState(false);
  const [questionLimit, setQuestionLimit] = useState<number>(15);
  const [mode, setMode] = useState<TestMode>('practice');

  const { attemptedIdSet, incorrectIdSet } = useMemo(() => {
    const attemptedSet = new Set<string>();
    const wrongSet = new Set<string>();
    const qMap = new Map(allQuestions.map((q) => [q.id, q]));

    for (const att of attempts) {
      for (const qId of att.questionIds) {
        const q = qMap.get(qId);
        const resp = att.responses[qId];
        if (q && isResponseAnswered(q, resp)) {
          attemptedSet.add(qId);
          if (!isResponseCorrect(q, resp)) {
            wrongSet.add(qId);
          }
        }
      }
    }
    return { attemptedIdSet: attemptedSet, incorrectIdSet: wrongSet };
  }, [attempts, allQuestions]);

  const matchingQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(q.categoryId)) {
        return false;
      }
      if (historyFilter === 'unattempted' && attemptedIdSet.has(q.id)) return false;
      if (historyFilter === 'incorrect' && !incorrectIdSet.has(q.id)) return false;
      if (historyFilter === 'bookmarked' && !bookmarkedIds.includes(q.id)) return false;
      if (formatFilter !== 'all' && getQuestionFormat(q) !== formatFilter) return false;
      if (bloomsFilter !== 'all' && classifyQuestionBlooms(q).difficultyTier !== bloomsFilter) {
        return false;
      }
      if (pyqOnly && !getQuestionPyqInfo(q).askedPreviously) return false;
      if (visualOnly && !hasQuestionVisualMedia(q)) return false;
      if (bilingualOnly && !q.bilingualHi) return false;
      return true;
    });
  }, [
    allQuestions,
    selectedCategories,
    historyFilter,
    formatFilter,
    bloomsFilter,
    pyqOnly,
    visualOnly,
    bilingualOnly,
    attemptedIdSet,
    incorrectIdSet,
    bookmarkedIds,
  ]);

  if (!open) return null;

  const toggleCategory = (catId: ExamCategoryId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleLaunch = () => {
    const slice = matchingQuestions.slice(0, questionLimit);
    if (slice.length === 0) return;

    const parts: string[] = ['Custom QBank'];
    if (historyFilter !== 'all') {
      parts.push(
        historyFilter === 'unattempted'
          ? 'Unattempted'
          : historyFilter === 'incorrect'
          ? 'Incorrect Review'
          : 'Bookmarked'
      );
    }
    if (formatFilter !== 'all') parts.push(formatFilter.toUpperCase());
    if (bloomsFilter !== 'all') parts.push(bloomsFilter);
    if (bilingualOnly) parts.push('Bilingual HI');

    const streamLabel =
      selectedCategories.length === 0
        ? 'All 9 Exam Streams'
        : selectedCategories
            .map((id) => categories.find((c) => c.id === id)?.shortName ?? id)
            .slice(0, 3)
            .join(' · ');

    onLaunchCustomTest(parts.join(' · '), streamLabel, slice, mode);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qbank-builder-title"
      className="fixed inset-0 z-50 bg-[#1C1E21]/55 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl border border-[#DCE5E4] max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F8FAFB] border-b border-[#E2E8EA] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="qbank-builder-title"
                className="font-display font-bold text-lg text-[#1C1E21]"
              >
                Custom QBank Test Builder
              </h2>
              <p className="text-xs text-[#5A6570]">
                Build a tailored drill by exam stream, attempt status, question format, and Bloom&apos;s level.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Custom QBank Builder"
            className="w-8 h-8 rounded-lg border border-[#DCE5E4] flex items-center justify-center text-[#5A6570] hover:text-[#1C1E21]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Builder Controls */}
        <div className="p-6 space-y-5 max-h-[72vh] overflow-y-auto">
          {/* 1. Question Pool Status */}
          <div>
            <p className="text-xs font-bold text-[#1C1E21] mb-2">1. Question Status</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'all', label: `All (${allQuestions.length})` },
                  {
                    id: 'unattempted',
                    label: `Unattempted (${Math.max(0, allQuestions.length - attemptedIdSet.size)})`,
                  },
                  { id: 'incorrect', label: `Incorrect (${incorrectIdSet.size})` },
                  { id: 'bookmarked', label: `Bookmarked (${bookmarkedIds.length})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHistoryFilter(opt.id)}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors tabular-nums ${
                    historyFilter === opt.id
                      ? 'bg-[#167C73] border-[#167C73] text-white'
                      : 'bg-white border-[#DCE5E4] text-[#5A6570] hover:border-[#167C73] hover:text-[#1C1E21]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Exam Streams (Multi-Select) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-[#1C1E21]">
                2. Exam Streams ({selectedCategories.length === 0 ? 'All Selected' : `${selectedCategories.length} selected`})
              </p>
              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCategories([])}
                  className="text-xs font-semibold text-[#167C73] hover:underline"
                >
                  Select All
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const active = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`px-3 py-2 rounded-lg border text-left text-xs font-semibold transition-colors truncate ${
                      active
                        ? 'bg-[#EEF7F6] border-[#167C73] text-[#0F625A]'
                        : 'bg-white border-[#DCE5E4] text-[#5A6570] hover:border-[#167C73]'
                    }`}
                  >
                    {cat.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Question Format & Bloom's Tier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="qbank-format-select"
                className="block text-xs font-bold text-[#1C1E21] mb-1.5"
              >
                3. Question Format
              </label>
              <select
                id="qbank-format-select"
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as 'all' | QuestionFormat)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="all">All Formats (MCQ, NAT, MSQ, Passages)</option>
                <option value="mcq">Single-Choice MCQ</option>
                <option value="nat">Numerical Answer Type (NAT)</option>
                <option value="msq">Multi-Select (MSQ)</option>
                <option value="passage">Passage / DI Caselet / Code</option>
                <option value="assertion-reason">Assertion–Reason</option>
                <option value="match">Match-the-Following</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="qbank-blooms-select"
                className="block text-xs font-bold text-[#1C1E21] mb-1.5"
              >
                4. Bloom&apos;s Difficulty Tier
              </label>
              <select
                id="qbank-blooms-select"
                value={bloomsFilter}
                onChange={(e) => setBloomsFilter(e.target.value as 'all' | DifficultyTier)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="all">All Bloom&apos;s Levels (L1–L6)</option>
                <option value="Easy">Easy · Remember &amp; Understand (L1–L2)</option>
                <option value="Medium">Medium · Apply &amp; Analyze (L3–L4)</option>
                <option value="Hard">Hard · Evaluate &amp; Create (L5–L6)</option>
              </select>
            </div>
          </div>

          {/* 4. Quality Filters + Question Count + Launch Mode */}
          <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[#EEF2F3]">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
              <input
                type="checkbox"
                checked={pyqOnly}
                onChange={(e) => setPyqOnly(e.target.checked)}
                className="accent-[#167C73] rounded"
              />
              <span>Previously Asked (PYQ) Only</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
              <input
                type="checkbox"
                checked={visualOnly}
                onChange={(e) => setVisualOnly(e.target.checked)}
                className="accent-[#167C73] rounded"
              />
              <span>With Diagrams Only</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
              <input
                type="checkbox"
                checked={bilingualOnly}
                onChange={(e) => setBilingualOnly(e.target.checked)}
                className="accent-[#167C73] rounded"
              />
              <span>Bilingual (EN + हिन्दी) Only</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EEF2F3]">
            <div>
              <p className="text-xs font-bold text-[#1C1E21] mb-2">Questions in Drill</p>
              <div className="inline-flex items-center gap-1.5">
                {[5, 10, 15, 20, 25].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionLimit(count)}
                    className={`px-3 py-1.5 rounded-lg border font-mono-tabular text-xs font-semibold ${
                      questionLimit === count
                        ? 'bg-[#167C73] border-[#167C73] text-white'
                        : 'bg-white border-[#DCE5E4] text-[#5A6570] hover:border-[#167C73]'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#1C1E21] mb-2">Launch Mode</p>
              <div className="inline-flex p-1 rounded-lg bg-[#F3F6F7] border border-[#E2E8EA]">
                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    mode === 'practice'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#5A6570] hover:text-[#1C1E21]'
                  }`}
                >
                  Practice (Instant Solutions)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('exam')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    mode === 'exam'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#5A6570] hover:text-[#1C1E21]'
                  }`}
                >
                  Timed CBT
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8FAFB] border-t border-[#E2E8EA] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#5A6570] tabular-nums">
            Matching pool:{' '}
            <strong className="text-[#167C73] font-bold">
              {matchingQuestions.length} question{matchingQuestions.length === 1 ? '' : 's'}
            </strong>
            {matchingQuestions.length > 0 &&
              ` · Will launch ${Math.min(questionLimit, matchingQuestions.length)} Qs`}
          </p>

          <button
            type="button"
            disabled={matchingQuestions.length === 0}
            onClick={handleLaunch}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-45 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>
              Start Custom QBank ({Math.min(questionLimit, matchingQuestions.length)} Qs)
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
