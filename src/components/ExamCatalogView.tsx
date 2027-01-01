import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  CircuitBoard,
  Clock,
  Cpu,
  Download,
  GraduationCap,
  Image as ImageIcon,
  Landmark,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Train,
} from 'lucide-react';
import type {
  DifficultyTier,
  ExamCategory,
  ExamCategoryId,
  ExamTrack,
  McqQuestion,
  QuestionFormat,
  TestMode,
} from '../types/portal';
import {
  questionMatchesTrack,
  type BankBookSummary,
  type ClassturnBankIndex,
} from '../utils/classturnBankLoader';
import {
  classifyQuestionBlooms,
  getQuestionPyqInfo,
  hasQuestionVisualMedia,
} from '../utils/bloomsTaxonomy';
import { formatQuestionFormatLabel, getQuestionFormat } from '../utils/examEngine';

interface ExamCatalogViewProps {
  categories: ExamCategory[];
  tracks: ExamTrack[];
  questions: McqQuestion[];
  selectedCategoryId: ExamCategoryId | null;
  preparedBankIndex: ClassturnBankIndex | null;
  onStartPreparedBook: (book: BankBookSummary, mode: TestMode) => void;
  onExportPreparedBook: (book: BankBookSummary) => void;
  onSelectCategory: (id: ExamCategoryId | null) => void;
  onStartExam: (track: ExamTrack, mode: TestMode) => void;
  onStartCategoryPractice: (category: ExamCategory, mode: TestMode) => void;
  onStartCustomFilteredTest: (
    title: string,
    branchLabel: string,
    questions: McqQuestion[],
    mode: TestMode
  ) => void;
  onOpenQBankBuilder: () => void;
  onStartMultiFormatTest: (mode: TestMode) => void;
  onBackHome: () => void;
}

const CATEGORY_ICON_MAP = {
  Cpu,
  Stethoscope,
  Landmark,
  CircuitBoard,
  Train,
  Building2,
  Scale,
  BookOpen,
  GraduationCap,
} as const;

type ContentTypeFilter = 'all' | 'pyq' | 'visual' | 'bilingual';

export function ExamCatalogView({
  categories,
  tracks,
  questions,
  selectedCategoryId,
  preparedBankIndex,
  onStartPreparedBook,
  onExportPreparedBook,
  onSelectCategory,
  onStartExam,
  onStartCategoryPractice,
  onStartCustomFilteredTest,
  onOpenQBankBuilder,
  onStartMultiFormatTest,
  onBackHome,
}: ExamCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<TestMode>('exam');
  const [bloomsFilter, setBloomsFilter] = useState<'all' | DifficultyTier>('all');
  const [contentFilter, setContentFilter] = useState<ContentTypeFilter>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filter individual questions using Bloom's Tier, PYQ status, Visual Diagram flag, Category & Search
  const filteredPoolQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedCategoryId && q.categoryId !== selectedCategoryId) return false;
      if (bloomsFilter !== 'all') {
        const { difficultyTier } = classifyQuestionBlooms(q);
        if (difficultyTier !== bloomsFilter) return false;
      }
      if (contentFilter === 'pyq' && !getQuestionPyqInfo(q).askedPreviously) return false;
      if (contentFilter === 'visual' && !hasQuestionVisualMedia(q)) return false;
      if (contentFilter === 'bilingual' && !q.bilingualHi) return false;
      if (formatFilter !== 'all' && getQuestionFormat(q) !== formatFilter) return false;
      if (normalizedQuery) {
        const pyq = getQuestionPyqInfo(q);
        const hay = [
          q.examName,
          q.branch,
          q.subject,
          q.topic,
          q.question,
          formatQuestionFormatLabel(getQuestionFormat(q)),
          pyq.examTag ?? '',
          pyq.year ? String(pyq.year) : '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [questions, selectedCategoryId, bloomsFilter, contentFilter, formatFilter, normalizedQuery]);

  const hasActiveAcademicFilter =
    bloomsFilter !== 'all' || contentFilter !== 'all' || formatFilter !== 'all';

  const matchingTracks = useMemo(() => {
    return tracks.filter((track) => {
      if (
        selectedCategoryId &&
        track.categoryId !== selectedCategoryId &&
        track.id !== 'visual-pyq-blooms-spotlight' &&
        track.id !== 'multi-format-pro-cbt'
      ) {
        return false;
      }
      const trackQuestions = filteredPoolQuestions.filter((q) => questionMatchesTrack(q, track.id));
      if (hasActiveAcademicFilter && trackQuestions.length === 0) return false;
      if (!normalizedQuery) return true;
      const allTrackQs = questions.filter((q) => questionMatchesTrack(q, track.id));
      const text = [
        track.name,
        track.branch,
        track.code,
        track.description,
        ...track.subjects,
        ...allTrackQs.map((q) => `${q.topic} ${q.subject} ${q.question}`),
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(normalizedQuery);
    });
  }, [tracks, selectedCategoryId, normalizedQuery, questions, filteredPoolQuestions, hasActiveAcademicFilter]);

  const matchingCategories = useMemo(() => {
    if (!normalizedQuery) return categories;
    return categories.filter((cat) => {
      const text = [
        cat.name,
        cat.tagline,
        cat.description,
        ...cat.branches,
        ...cat.targetExams,
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(normalizedQuery);
    });
  }, [categories, normalizedQuery]);

  const countQuestionsForCategory = (catId: ExamCategoryId) =>
    filteredPoolQuestions.filter((q) => q.categoryId === catId).length;

  const countQuestionsForTrack = (trackId: string) =>
    filteredPoolQuestions.filter((q) => questionMatchesTrack(q, trackId)).length;

  const customFilterLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedCategory) parts.push(selectedCategory.shortName);
    if (formatFilter !== 'all') parts.push(formatQuestionFormatLabel(formatFilter));
    if (bloomsFilter !== 'all') parts.push(`${bloomsFilter} (Bloom's)`);
    if (contentFilter === 'pyq') parts.push('Previously Asked PYQ');
    if (contentFilter === 'visual') parts.push('Visual & Diagram MCQs');
    if (contentFilter === 'bilingual') parts.push('Bilingual EN + हिन्दी');
    return parts.length > 0 ? parts.join(' · ') : 'Filtered Practice Set';
  }, [selectedCategory, formatFilter, bloomsFilter, contentFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* ClassTurn /labs-style Top Directory Toolbar */}
      <section
        aria-label="Exam directory navigation and academic filters"
        className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 sm:p-5 mb-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEF2F3]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (selectedCategory ? onSelectCategory(null) : onBackHome())}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#EEF7F6] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              <button
                type="button"
                onClick={onBackHome}
                className="text-[#167C73] hover:underline font-medium whitespace-nowrap"
              >
                Home
              </button>
              <ChevronRight className="w-4 h-4 text-[#9AA6B2] shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className={`whitespace-nowrap ${
                  selectedCategory
                    ? 'text-[#167C73] hover:underline font-medium'
                    : 'text-[#1C1E21] font-semibold bg-[#F3F6F7] px-2.5 py-0.5 rounded-md'
                }`}
              >
                All Exam Streams
              </button>
              {selectedCategory && (
                <>
                  <ChevronRight className="w-4 h-4 text-[#9AA6B2] shrink-0" aria-hidden="true" />
                  <span className="text-[#1C1E21] font-semibold bg-[#F3F6F7] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                    {selectedCategory.name}
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Interactive Test Mode Segmented Control */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Test launch mode"
              className="inline-flex items-center p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
            >
              <button
                type="button"
                onClick={() => setSelectedMode('exam')}
                aria-pressed={selectedMode === 'exam'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedMode === 'exam'
                    ? 'bg-[#167C73] text-white shadow-xs'
                    : 'text-[#5A6570] hover:text-[#1C1E21]'
                }`}
              >
                Timed CBT Exam
              </button>
              <button
                type="button"
                onClick={() => setSelectedMode('practice')}
                aria-pressed={selectedMode === 'practice'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedMode === 'practice'
                    ? 'bg-[#167C73] text-white shadow-xs'
                    : 'text-[#5A6570] hover:text-[#1C1E21]'
                }`}
              >
                Practice (Instant Answers)
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenQBankBuilder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#167C73] bg-[#EEF7F6] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Custom QBank Builder</span>
            </button>

            {(searchQuery || hasActiveAcademicFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setBloomsFilter('all');
                  setContentFilter('all');
                  setFormatFilter('all');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5E4] text-xs font-medium text-[#5A6570] hover:text-[#1C1E21] hover:bg-[#F8FAFB] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Full-width Search Bar */}
        <div className="pt-4">
          <label htmlFor="catalog-search" className="sr-only">
            Search exam categories, branches, subjects, topics, or PYQ years
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#7C8994] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exams, subjects, topics, or PYQ year (e.g., Physics Friction, NEET Biology, GATE CS, 2023)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE5E4] bg-[#F8FAFB] focus:bg-white text-sm text-[#1C1E21] placeholder:text-[#7C8994] focus:outline-none focus:border-[#167C73] focus:ring-2 focus:ring-[#167C73]/20 transition-colors"
            />
          </div>
        </div>

        {/* Bloom's Taxonomy Difficulty + PYQ / Visual Interactive Filter Bar */}
        <div className="pt-4 mt-4 border-t border-[#EEF2F3] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by Bloom's difficulty tier"
              className="inline-flex flex-wrap items-center p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
            >
              {(
                [
                  { id: 'all', label: 'All Levels' },
                  { id: 'Easy', label: 'Easy (L1–L2)' },
                  { id: 'Medium', label: 'Medium (L3–L4)' },
                  { id: 'Hard', label: 'Hard (L5–L6)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBloomsFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bloomsFilter === opt.id
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#5A6570] hover:text-[#1C1E21]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Filter by PYQ, visual diagrams, or bilingual Hindi"
              className="inline-flex flex-wrap items-center p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
            >
              {(
                [
                  { id: 'all', label: 'All Questions' },
                  { id: 'pyq', label: 'Previously Asked (PYQ)' },
                  { id: 'visual', label: 'With Diagrams' },
                  { id: 'bilingual', label: 'Bilingual हिन्दी' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setContentFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    contentFilter === opt.id
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#5A6570] hover:text-[#1C1E21]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label htmlFor="catalog-format-filter" className="sr-only">
              Filter by exam question format
            </label>
            <select
              id="catalog-format-filter"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'all' | QuestionFormat)}
              className="px-3 py-2 rounded-lg border border-[#DCE5E4] bg-white text-xs font-semibold text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
            >
              <option value="all">All Exam Formats</option>
              <option value="nat">Numerical (NAT)</option>
              <option value="msq">Multi-Select (MSQ)</option>
              <option value="passage">Passage / DI Caselets</option>
              <option value="assertion-reason">Assertion–Reason</option>
              <option value="match">Match Columns</option>
              <option value="mcq">Single-Choice MCQ</option>
            </select>
          </div>

          {hasActiveAcademicFilter && (
            <button
              type="button"
              disabled={filteredPoolQuestions.length === 0}
              onClick={() =>
                onStartCustomFilteredTest(
                  customFilterLabel,
                  'Custom Bloom’s, Format & PYQ Selection',
                  filteredPoolQuestions.slice(0, 25),
                  selectedMode
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>
                Launch Filtered Practice ({Math.min(25, filteredPoolQuestions.length)} of{' '}
                {filteredPoolQuestions.length} Qs)
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Verified Textbook Bank Spotlight */}
      {!selectedCategory && !normalizedQuery && !hasActiveAcademicFilter && preparedBankIndex && preparedBankIndex.books.length > 0 && (
        <section className="mb-8 rounded-2xl border border-[#CED0D4] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#167C73]">
              <CheckCircle2 className="w-4 h-4" />
              <span>ClassTurn Verified Textbook Bank ({preparedBankIndex.totalQuestions} MCQs · {preparedBankIndex.totalUniqueSvgs} Original SVGs)</span>
            </div>
            <span className="text-xs text-[#65676B]">Blind-Solver Verified · 0 Copyrighted Images</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {preparedBankIndex.books.map((book) => (
              <div key={book.subjectId} className="flex flex-wrap items-center justify-between gap-3 w-full rounded-xl border border-[#CED0D4] bg-[#F7F8FA] px-4 py-3">
                <div>
                  <p className="font-display font-bold text-sm text-[#1C1E21]">{book.title}</p>
                  <p className="text-xs text-[#65676B] tabular-nums">
                    {book.totalQuestions} MCQs · {book.chapters.length} chapter(s) · {book.totalChunksCompleted}/{book.totalChunksInBook} chunks · {book.totalUniqueSvgs} SVGs
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartPreparedBook(book, selectedMode)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors"
                  >
                    Launch Full Bank ({book.totalQuestions})
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(book.categoryId)}
                    className="px-3 py-1.5 rounded-lg border border-[#CED0D4] bg-white text-[#1C1E21] hover:border-[#167C73] text-xs font-semibold transition-colors"
                  >
                    By Chapter
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPreparedBook(book)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CED0D4] bg-white text-[#167C73] hover:bg-[#F0F2F5] text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Level 1: Category Grid */}
      {!selectedCategory && !normalizedQuery && !hasActiveAcademicFilter && (
        <section aria-labelledby="select-category-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h1
                id="select-category-heading"
                className="font-display font-bold text-2xl text-[#167C73]"
              >
                Select an Exam Category
              </h1>
              <p className="text-sm text-[#5A6570] mt-1">
                Choose an Indian competitive exam stream, launch the Multi-Format Pro CBT, or build
                a custom QBank set.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onStartMultiFormatTest(selectedMode)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Multi-Format CBT (NAT · MSQ · हिन्दी)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setContentFilter('visual')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#167C73] bg-[#EEF7F6] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Visual &amp; Diagram MCQs</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {matchingCategories.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.iconName];
              const qCount = countQuestionsForCategory(cat.id);
              const tCount = tracks.filter((t) => t.categoryId === cat.id).length;

              return (
                <article
                  key={cat.id}
                  className="bg-white rounded-2xl border border-[#DCE5E4] hover:border-[#167C73] p-6 flex flex-col justify-between transition-colors shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-medium text-[#5A6570] tabular-nums">
                        {tCount} Papers · {qCount} MCQs
                      </span>
                    </div>

                    <h2 className="font-display font-bold text-lg text-[#1C1E21] mb-1.5">
                      {cat.name}
                    </h2>
                    <p className="text-xs font-medium text-[#167C73] mb-3">{cat.tagline}</p>
                    <p className="text-sm text-[#5A6570] leading-relaxed mb-4">
                      {cat.description}
                    </p>
                    <p className="text-xs text-[#5A6570] mb-5">
                      <span className="font-semibold text-[#1C1E21]">Exams: </span>
                      {cat.targetExams.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 pt-4 border-t border-[#EEF2F3]">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>View Branches &amp; Papers</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCategoryPractice(cat, selectedMode)}
                      className="py-2.5 px-3.5 rounded-lg border border-[#DCE5E4] hover:border-[#167C73] text-[#1C1E21] hover:text-[#167C73] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      All {qCount} Qs
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Level 2: Drilled-down Category Papers OR Search / Academic Filter Results */}
      {(selectedCategory || normalizedQuery || hasActiveAcademicFilter) && (
        <section aria-labelledby="papers-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 id="papers-heading" className="font-display font-bold text-2xl text-[#167C73]">
                {selectedCategory
                  ? selectedCategory.name
                  : hasActiveAcademicFilter
                  ? customFilterLabel
                  : `Search Results for "${searchQuery.trim()}"`}
              </h1>
              <p className="text-sm text-[#5A6570] mt-1 tabular-nums">
                {filteredPoolQuestions.length} matching MCQs across {matchingTracks.length} exam
                paper(s) · Launch mode:{' '}
                {selectedMode === 'exam'
                  ? 'Timed CBT Exam'
                  : 'Practice Mode (instant explanations & diagrams)'}
              </p>
            </div>

            {selectedCategory && countQuestionsForCategory(selectedCategory.id) > 0 && (
              <button
                type="button"
                onClick={() =>
                  hasActiveAcademicFilter
                    ? onStartCustomFilteredTest(
                        customFilterLabel,
                        selectedCategory.tagline,
                        filteredPoolQuestions.filter((q) => q.categoryId === selectedCategory.id),
                        selectedMode
                      )
                    : onStartCategoryPractice(selectedCategory, selectedMode)
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EEF7F6] border border-[#167C73] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  Combined {selectedCategory.shortName} Test (
                  {countQuestionsForCategory(selectedCategory.id)} MCQs)
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {matchingTracks.length === 0 ? (
            <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-10 text-center">
              <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
                No exam papers matched your active filters
              </p>
              <p className="text-sm text-[#5A6570] mb-5">
                Reset Bloom&apos;s difficulty or PYQ/Diagram filters to browse all Indian exam
                streams.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setBloomsFilter('all');
                  setContentFilter('all');
                  setFormatFilter('all');
                  onSelectCategory(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#167C73] text-white text-xs font-semibold hover:bg-[#0F625A]"
              >
                Show All Exam Streams
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matchingTracks.map((track) => {
                const trackFilteredQs = filteredPoolQuestions.filter((q) => q.examId === track.id);
                const qCount = countQuestionsForTrack(track.id);
                const visualCount = trackFilteredQs.filter(hasQuestionVisualMedia).length;
                const pyqCount = trackFilteredQs.filter((q) => getQuestionPyqInfo(q).askedPreviously).length;

                return (
                  <article
                    key={track.id}
                    className="bg-white rounded-2xl border border-[#DCE5E4] hover:border-[#167C73] p-6 flex flex-col justify-between transition-colors shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-[#5A6570] mb-2">
                        <span className="font-mono-tabular font-semibold text-[#167C73]">
                          {track.code}
                        </span>
                        <span className="tabular-nums">{track.branch}</span>
                      </div>

                      <h2 className="font-display font-bold text-lg text-[#1C1E21] mb-2">
                        {track.name}
                      </h2>
                      <p className="text-sm text-[#5A6570] leading-relaxed mb-4">
                        {track.description}
                      </p>

                      {/* Unboxed clean metadata strip */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A6570] mb-4 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1C1E21]">
                          <Clock className="w-3.5 h-3.5 text-[#167C73]" aria-hidden="true" />
                          {track.durationMinutes} min
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{qCount} MCQs</span>
                        <span aria-hidden="true">·</span>
                        <span>Marking: {track.markingScheme.label}</span>
                        {pyqCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{pyqCount} PYQ</span>
                          </>
                        )}
                        {visualCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#167C73]">
                              {visualCount} Illustrated
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-[#5A6570] mb-6">
                        <span className="font-semibold text-[#1C1E21]">Subjects: </span>
                        {track.subjects.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 pt-4 border-t border-[#EEF2F3]">
                      <button
                        type="button"
                        onClick={() =>
                          hasActiveAcademicFilter
                            ? onStartCustomFilteredTest(
                                `${track.name} (${customFilterLabel})`,
                                track.branch,
                                trackFilteredQs,
                                selectedMode
                              )
                            : onStartExam(track, selectedMode)
                        }
                        disabled={qCount === 0}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-between transition-colors whitespace-nowrap"
                      >
                        <span>
                          {selectedMode === 'exam' ? 'Start CBT Exam' : 'Start Practice Mode'}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
