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
import {
  formatQuestionFormatLabel,
  getQuestionFormat,
  isResponseAnswered,
  isResponseCorrect,
} from '../utils/examEngine';

interface CustomQBankBuilderModalProps {
  open: boolean;
  onClose: () => void;
  categories: ExamCategory[];
  allQuestions: McqQuestion[];
  isLoadingBank?: boolean;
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
  isLoadingBank = false,
  attempts,
  bookmarkedIds,
  onLaunchCustomTest,
}: CustomQBankBuilderModalProps) {
  const [selectedCategories, setSelectedCategories] = useState<ExamCategoryId[]>([]);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [historyFilter, setHistoryFilter] = useState<HistoryStatusFilter>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');
  const [bloomsFilter, setBloomsFilter] = useState<'all' | DifficultyTier>('all');
  const [pyqOnly, setPyqOnly] = useState(false);
  const [visualOnly, setVisualOnly] = useState(false);
  const [bilingualOnly, setBilingualOnly] = useState(false);
  const [questionLimit, setQuestionLimit] = useState<number>(15);
  const [mode, setMode] = useState<TestMode>('practice');

  const activeCategories = useMemo(
    () => categories.filter((cat) => allQuestions.some((q) => q.categoryId === cat.id)),
    [categories, allQuestions]
  );

  const availableChapters = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();
    for (const q of allQuestions) {
      if (selectedCategories.length > 0 && !selectedCategories.includes(q.categoryId)) continue;
      const key = q.examId;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const label = q.unitName || q.chapterTitle || q.topic || 'General';
        map.set(key, { id: key, label: `${q.subject} · ${label}`, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allQuestions, selectedCategories]);

  const availableStats = useMemo(() => {
    let pyqCount = 0;
    let visualCount = 0;
    let bilingualCount = 0;
    const formats = new Map<QuestionFormat, number>();
    for (const q of allQuestions) {
      if (getQuestionPyqInfo(q).askedPreviously) pyqCount += 1;
      if (hasQuestionVisualMedia(q)) visualCount += 1;
      if (q.bilingualHi?.question) bilingualCount += 1;
      const fmt = getQuestionFormat(q);
      formats.set(fmt, (formats.get(fmt) ?? 0) + 1);
    }
    return {
      pyqCount,
      visualCount,
      bilingualCount,
      formats: Array.from(formats.entries()).filter(([, c]) => c > 0),
    };
  }, [allQuestions]);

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
      if (selectedChapters.length > 0 && !selectedChapters.includes(q.examId)) {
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
      if (bilingualOnly && !q.bilingualHi?.question) return false;
      return true;
    });
  }, [
    allQuestions,
    selectedCategories,
    selectedChapters,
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
    setSelectedChapters([]);
  };

  const toggleChapter = (chapterId: string) => {
    setSelectedChapters((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId]
    );
  };

  const handleLaunch = () => {
    const slice = matchingQuestions.slice(0, questionLimit);
    if (slice.length === 0) return;

    const parts: string[] = ['Custom Test'];
    if (historyFilter !== 'all') {
      parts.push(
        historyFilter === 'unattempted'
          ? 'Unattempted'
          : historyFilter === 'incorrect'
          ? 'Incorrect Review'
          : 'Bookmarked'
      );
    }
    if (formatFilter !== 'all') parts.push(formatQuestionFormatLabel(formatFilter));
    if (bloomsFilter !== 'all') parts.push(bloomsFilter);
    if (bilingualOnly) parts.push('EN + हिन्दी');

    const streamLabel =
      selectedCategories.length === 0
        ? 'All Subjects'
        : selectedCategories
            .map((id) => activeCategories.find((c) => c.id === id)?.shortName ?? id)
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
      <div className="bg-white rounded-2xl border border-[#CED0D4] max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-[#F7F8FA] border-b border-[#E4E6EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F0F2F5] border border-[#CED0D4] text-[#167C73] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="qbank-builder-title"
                className="font-display font-bold text-lg text-[#1C1E21]"
              >
                Custom Test Builder
              </h2>
              <p className="text-xs text-[#65676B]">
                Choose chapters, difficulty, question format, and test mode.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Custom Test Builder"
            className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B] hover:text-[#1C1E21]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[72vh] overflow-y-auto">
          {isLoadingBank && allQuestions.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#65676B]">
              Loading full question bank for Custom Test…
            </div>
          ) : (
            <>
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
                      : 'bg-white border-[#CED0D4] text-[#65676B] hover:border-[#167C73] hover:text-[#1C1E21]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {activeCategories.length > 1 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-[#1C1E21]">
                  2. Subject Group ({selectedCategories.length === 0 ? 'All' : selectedCategories.length})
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
                {activeCategories.map((cat) => {
                  const active = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-3 py-2 rounded-lg border text-left text-xs font-semibold transition-colors truncate ${
                        active
                          ? 'bg-[#167C73] border-[#167C73] text-white'
                          : 'bg-white border-[#CED0D4] text-[#1C1E21] hover:border-[#167C73]'
                      }`}
                    >
                      {cat.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {availableChapters.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-[#1C1E21]">
                  {activeCategories.length > 1 ? '3.' : '2.'} Chapters (
                  {selectedChapters.length === 0 ? 'All Chapters' : `${selectedChapters.length} selected`})
                </p>
                {selectedChapters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedChapters([])}
                    className="text-xs font-semibold text-[#167C73] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
                {availableChapters.map((ch) => {
                  const active = selectedChapters.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleChapter(ch.id)}
                      title={`${ch.label} (${ch.count} questions)`}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors tabular-nums ${
                        active
                          ? 'bg-[#167C73] border-[#167C73] text-white'
                          : 'bg-[#F7F8FA] border-[#CED0D4] text-[#1C1E21] hover:border-[#167C73]'
                      }`}
                    >
                      <span>{ch.label}</span>
                      <span className="opacity-70 ml-1">({ch.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {availableStats.formats.length > 1 && (
              <div>
                <label
                  htmlFor="qbank-format-select"
                  className="block text-xs font-bold text-[#1C1E21] mb-1.5"
                >
                  Question Format
                </label>
                <select
                  id="qbank-format-select"
                  value={formatFilter}
                  onChange={(e) => setFormatFilter(e.target.value as 'all' | QuestionFormat)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                >
                  <option value="all">All Formats</option>
                  {availableStats.formats.map(([fmt]) => (
                    <option key={fmt} value={fmt}>
                      {formatQuestionFormatLabel(fmt)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="qbank-blooms-select"
                className="block text-xs font-bold text-[#1C1E21] mb-1.5"
              >
                Difficulty Level
              </label>
              <select
                id="qbank-blooms-select"
                value={bloomsFilter}
                onChange={(e) => setBloomsFilter(e.target.value as 'all' | DifficultyTier)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="all">All Levels</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          {(availableStats.pyqCount > 0 ||
            availableStats.visualCount > 0 ||
            availableStats.bilingualCount > 0) && (
            <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[#E4E6EB]">
              {availableStats.pyqCount > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pyqOnly}
                    onChange={(e) => setPyqOnly(e.target.checked)}
                    className="accent-[#167C73] rounded"
                  />
                  <span>PYQ Only</span>
                </label>
              )}
              {availableStats.visualCount > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visualOnly}
                    onChange={(e) => setVisualOnly(e.target.checked)}
                    className="accent-[#167C73] rounded"
                  />
                  <span>With Diagrams Only</span>
                </label>
              )}
              {availableStats.bilingualCount > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bilingualOnly}
                    onChange={(e) => setBilingualOnly(e.target.checked)}
                    className="accent-[#167C73] rounded"
                  />
                  <span>Bilingual (EN + हिन्दी) Only</span>
                </label>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4E6EB]">
            <div>
              <p className="text-xs font-bold text-[#1C1E21] mb-2">Number of Questions</p>
              <div className="inline-flex items-center gap-1.5">
                {[5, 10, 15, 20, 25].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionLimit(count)}
                    className={`px-3 py-1.5 rounded-lg border font-mono-tabular text-xs font-semibold ${
                      questionLimit === count
                        ? 'bg-[#167C73] border-[#167C73] text-white'
                        : 'bg-white border-[#CED0D4] text-[#65676B] hover:border-[#167C73]'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#1C1E21] mb-2">Mode</p>
              <div className="inline-flex p-1 rounded-lg bg-[#F0F2F5] border border-[#E4E6EB]">
                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    mode === 'practice'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  Practice Mode
                </button>
                <button
                  type="button"
                  onClick={() => setMode('exam')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    mode === 'exam'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  Timed Mock Test
                </button>
              </div>
            </div>
          </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 bg-[#F7F8FA] border-t border-[#E4E6EB] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#65676B] tabular-nums">
            Matching:{' '}
            <strong className="text-[#167C73] font-bold">
              {matchingQuestions.length} question{matchingQuestions.length === 1 ? '' : 's'}
            </strong>
          </p>

          <button
            type="button"
            disabled={matchingQuestions.length === 0}
            onClick={handleLaunch}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-45 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Start Test ({Math.min(questionLimit, matchingQuestions.length)} Qs)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
