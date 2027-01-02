import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronRight,
  CircuitBoard,
  Clock,
  Cpu,
  GraduationCap,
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
import { questionMatchesTrack } from '../utils/classturnBankLoader';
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
  onSelectCategory,
  onStartExam,
  onStartCategoryPractice,
  onStartCustomFilteredTest,
  onOpenQBankBuilder,
  onBackHome,
}: ExamCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<TestMode>('practice');
  const [bloomsFilter, setBloomsFilter] = useState<'all' | DifficultyTier>('all');
  const [contentFilter, setContentFilter] = useState<ContentTypeFilter>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');

  const activeCategories = useMemo(
    () => categories.filter((c) => questions.some((q) => q.categoryId === c.id)),
    [categories, questions]
  );

  const selectedCategory = useMemo(
    () => activeCategories.find((c) => c.id === selectedCategoryId) ?? null,
    [activeCategories, selectedCategoryId]
  );

  const availableStats = useMemo(() => {
    let pyqCount = 0;
    let visualCount = 0;
    let bilingualCount = 0;
    const formats = new Map<QuestionFormat, number>();
    for (const q of questions) {
      if (getQuestionPyqInfo(q).askedPreviously) pyqCount += 1;
      if (hasQuestionVisualMedia(q)) visualCount += 1;
      if (q.bilingualHi?.question) bilingualCount += 1;
      const fmt = getQuestionFormat(q);
      formats.set(fmt, (formats.get(fmt) ?? 0) + 1);
    }
    return { pyqCount, visualCount, bilingualCount, formats };
  }, [questions]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPoolQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedCategoryId && q.categoryId !== selectedCategoryId) return false;
      if (bloomsFilter !== 'all') {
        const { difficultyTier } = classifyQuestionBlooms(q);
        if (difficultyTier !== bloomsFilter) return false;
      }
      if (contentFilter === 'pyq' && !getQuestionPyqInfo(q).askedPreviously) return false;
      if (contentFilter === 'visual' && !hasQuestionVisualMedia(q)) return false;
      if (contentFilter === 'bilingual' && !q.bilingualHi?.question) return false;
      if (formatFilter !== 'all' && getQuestionFormat(q) !== formatFilter) return false;
      if (normalizedQuery) {
        const hay = [
          q.examName,
          q.branch,
          q.subject,
          q.chapterTitle ?? '',
          q.topic,
          q.question,
          formatQuestionFormatLabel(getQuestionFormat(q)),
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
      if (selectedCategoryId && track.categoryId !== selectedCategoryId) return false;
      const trackQuestions = filteredPoolQuestions.filter((q) => questionMatchesTrack(q, track));
      if (hasActiveAcademicFilter && trackQuestions.length === 0) return false;
      if (!normalizedQuery) return true;
      const allTrackQs = questions.filter((q) => questionMatchesTrack(q, track));
      const text = [
        track.name,
        track.unitName ?? '',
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

  const groupedMatchingTracks = useMemo(() => {
    const groups = new Map<string, { subject: string; unitName: string; tracks: ExamTrack[] }>();
    for (const track of matchingTracks) {
      const subjectLabel = track.subjects[0] || track.branch;
      const unitLabel = track.unitName || track.code;
      const key = `${track.subjectId || subjectLabel}::${unitLabel}`;
      const existing = groups.get(key);
      if (existing) {
        existing.tracks.push(track);
      } else {
        groups.set(key, { subject: subjectLabel, unitName: unitLabel, tracks: [track] });
      }
    }
    return Array.from(groups.values());
  }, [matchingTracks]);

  const countQuestionsForCategory = (catId: ExamCategoryId) =>
    filteredPoolQuestions.filter((q) => q.categoryId === catId).length;

  const customFilterLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedCategory) parts.push(selectedCategory.shortName);
    if (formatFilter !== 'all') parts.push(formatQuestionFormatLabel(formatFilter));
    if (bloomsFilter !== 'all') parts.push(`${bloomsFilter} Level`);
    if (contentFilter === 'pyq') parts.push('PYQ');
    if (contentFilter === 'visual') parts.push('With Diagrams');
    if (contentFilter === 'bilingual') parts.push('EN + हिन्दी');
    return parts.length > 0 ? parts.join(' · ') : 'Filtered Practice Set';
  }, [selectedCategory, formatFilter, bloomsFilter, contentFilter]);

  const contentOptions: Array<{ id: ContentTypeFilter; label: string }> = [
    { id: 'all', label: 'All Questions' },
    ...(availableStats.pyqCount > 0 ? [{ id: 'pyq' as const, label: 'PYQ' }] : []),
    ...(availableStats.visualCount > 0 ? [{ id: 'visual' as const, label: 'With Diagrams' }] : []),
    ...(availableStats.bilingualCount > 0 ? [{ id: 'bilingual' as const, label: 'EN + हिन्दी' }] : []),
  ];

  const formatOptions = Array.from(availableStats.formats.entries()).filter(([, count]) => count > 0);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <section
        aria-label="Question Bank navigation and filters"
        className="bg-white rounded-2xl border border-[#CED0D4] shadow-[0_1px_2px_rgba(0,0,0,0.06)] p-4 sm:p-5 mb-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E4E6EB]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (selectedCategory ? onSelectCategory(null) : onBackHome())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#F0F2F5] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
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
              <ChevronRight className="w-4 h-4 text-[#65676B] shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className={`whitespace-nowrap ${
                  selectedCategory
                    ? 'text-[#167C73] hover:underline font-medium'
                    : 'text-[#1C1E21] font-semibold bg-[#F0F2F5] px-2.5 py-0.5 rounded-md'
                }`}
              >
                Question Bank
              </button>
              {selectedCategory && (
                <>
                  <ChevronRight className="w-4 h-4 text-[#65676B] shrink-0" aria-hidden="true" />
                  <span className="text-[#1C1E21] font-semibold bg-[#F0F2F5] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                    {selectedCategory.name}
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Test launch mode"
              className="inline-flex items-center p-1 bg-[#F0F2F5] rounded-lg border border-[#E4E6EB]"
            >
              <button
                type="button"
                onClick={() => setSelectedMode('practice')}
                aria-pressed={selectedMode === 'practice'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedMode === 'practice'
                    ? 'bg-[#167C73] text-white'
                    : 'text-[#65676B] hover:text-[#1C1E21]'
                }`}
              >
                Practice Mode
              </button>
              <button
                type="button"
                onClick={() => setSelectedMode('exam')}
                aria-pressed={selectedMode === 'exam'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedMode === 'exam'
                    ? 'bg-[#167C73] text-white'
                    : 'text-[#65676B] hover:text-[#1C1E21]'
                }`}
              >
                Timed Mock Test
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenQBankBuilder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] hover:text-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Custom Test</span>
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CED0D4] text-xs font-medium text-[#65676B] hover:text-[#1C1E21] hover:bg-[#F0F2F5] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="pt-4">
          <label htmlFor="catalog-search" className="sr-only">
            Search subjects, chapters, or topics
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects, chapters, or topics..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CED0D4] bg-[#F7F8FA] focus:bg-white text-sm text-[#1C1E21] placeholder:text-[#65676B] focus:outline-none focus:border-[#167C73] focus:ring-2 focus:ring-[#167C73]/20 transition-colors"
            />
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-[#E4E6EB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Filter by difficulty level"
              className="inline-flex flex-wrap items-center p-1 bg-[#F0F2F5] rounded-lg border border-[#E4E6EB]"
            >
              {(
                [
                  { id: 'all', label: 'All Levels' },
                  { id: 'Easy', label: 'Easy' },
                  { id: 'Medium', label: 'Medium' },
                  { id: 'Hard', label: 'Hard' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBloomsFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bloomsFilter === opt.id
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {contentOptions.length > 1 && (
              <div
                role="group"
                aria-label="Filter by content type"
                className="inline-flex flex-wrap items-center p-1 bg-[#F0F2F5] rounded-lg border border-[#E4E6EB]"
              >
                {contentOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContentFilter(opt.id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      contentFilter === opt.id
                        ? 'bg-[#167C73] text-white'
                        : 'text-[#65676B] hover:text-[#1C1E21]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {formatOptions.length > 1 && (
              <select
                id="catalog-format-filter"
                aria-label="Filter by question format"
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as 'all' | QuestionFormat)}
                className="px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-xs font-semibold text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="all">All Formats</option>
                {formatOptions.map(([fmt]) => (
                  <option key={fmt} value={fmt}>
                    {formatQuestionFormatLabel(fmt)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {hasActiveAcademicFilter && (
            <button
              type="button"
              disabled={filteredPoolQuestions.length === 0}
              onClick={() =>
                onStartCustomFilteredTest(
                  customFilterLabel,
                  'Filtered Practice',
                  filteredPoolQuestions.slice(0, 25),
                  selectedMode
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>
                Start Filtered Test ({Math.min(25, filteredPoolQuestions.length)} of{' '}
                {filteredPoolQuestions.length})
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {!selectedCategory && !normalizedQuery && !hasActiveAcademicFilter && (
        <section aria-labelledby="select-category-heading">
          <div className="mb-5">
            <h1
              id="select-category-heading"
              className="font-display font-bold text-2xl text-[#1C1E21]"
            >
              Question Bank
            </h1>
            <p className="text-sm text-[#65676B] mt-1">
              Choose a category or jump into any chapter below.
            </p>
          </div>

          {activeCategories.length === 0 ? (
            <div className="bg-[#F7F8FA] rounded-2xl border border-dashed border-[#CED0D4] p-10 text-center text-sm text-[#65676B]">
              No questions are available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeCategories.map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.iconName];
                const qCount = countQuestionsForCategory(cat.id);
                const tCount = tracks.filter((t) => t.categoryId === cat.id).length;

                return (
                  <article
                    key={cat.id}
                    className="bg-white rounded-2xl border border-[#CED0D4] hover:border-[#167C73] p-6 flex flex-col justify-between transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-[#F0F2F5] border border-[#E4E6EB] text-[#167C73] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-medium text-[#65676B] tabular-nums">
                          {tCount} Sets · {qCount} Questions
                        </span>
                      </div>

                      <h2 className="font-display font-bold text-lg text-[#1C1E21] mb-1.5">
                        {cat.name}
                      </h2>
                      <p className="text-xs font-medium text-[#167C73] mb-3">{cat.tagline}</p>
                      <p className="text-sm text-[#65676B] leading-relaxed mb-4">
                        {cat.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 pt-4 border-t border-[#E4E6EB]">
                      <button
                        type="button"
                        onClick={() => onSelectCategory(cat.id)}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span>View Units &amp; Tests</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartCategoryPractice(cat, selectedMode)}
                        className="py-2.5 px-3.5 rounded-lg border border-[#CED0D4] hover:border-[#167C73] text-[#1C1E21] hover:text-[#167C73] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        All {qCount} Qs
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {(selectedCategory || normalizedQuery || hasActiveAcademicFilter) && (
        <section aria-labelledby="papers-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 id="papers-heading" className="font-display font-bold text-2xl text-[#1C1E21]">
                {selectedCategory
                  ? selectedCategory.name
                  : hasActiveAcademicFilter
                  ? customFilterLabel
                  : `Search Results for "${searchQuery.trim()}"`}
              </h1>
              <p className="text-sm text-[#65676B] mt-1 tabular-nums">
                {filteredPoolQuestions.length} question{filteredPoolQuestions.length === 1 ? '' : 's'} across{' '}
                {matchingTracks.length} set{matchingTracks.length === 1 ? '' : 's'}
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
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  Start All ({countQuestionsForCategory(selectedCategory.id)} Questions)
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {matchingTracks.length === 0 ? (
            <div className="bg-[#F7F8FA] rounded-2xl border border-dashed border-[#CED0D4] p-10 text-center">
              <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
                No sets matched your filters
              </p>
              <p className="text-sm text-[#65676B] mb-5">
                Reset filters to view all available subjects, units, and 20-MCQ test sets.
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
                className="px-4 py-2 rounded-lg bg-[#167C73] text-white text-xs font-semibold hover:bg-[#0F5C54]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedMatchingTracks.map((group) => {
                const groupQuestionsCount = group.tracks.reduce(
                  (sum, tr) =>
                    sum + filteredPoolQuestions.filter((q) => questionMatchesTrack(q, tr)).length,
                  0
                );
                return (
                  <article
                    key={`${group.subject}::${group.unitName}`}
                    className="bg-white rounded-2xl border border-[#CED0D4] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E4E6EB]">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#167C73] uppercase tracking-wide">
                          {group.subject}
                        </span>
                        <h2 className="font-display font-bold text-lg text-[#1C1E21]">
                          {group.unitName}
                        </h2>
                      </div>
                      <span className="text-xs font-semibold text-[#65676B] tabular-nums whitespace-nowrap">
                        {groupQuestionsCount} Question{groupQuestionsCount === 1 ? '' : 's'} ·{' '}
                        {group.tracks.length} Test{group.tracks.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {group.tracks.map((track) => {
                        const trackFilteredQs = filteredPoolQuestions.filter((q) =>
                          questionMatchesTrack(q, track)
                        );
                        const qCount = trackFilteredQs.length;
                        const visualCount = trackFilteredQs.filter(hasQuestionVisualMedia).length;
                        const testTitle = track.setNumber ? `Test ${track.setNumber}` : track.name;
                        return (
                          <div
                            key={track.id}
                            className="rounded-xl border border-[#CED0D4] bg-[#F7F8FA] hover:border-[#167C73] p-3.5 flex flex-col justify-between gap-3 transition-colors"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <h3 className="font-display font-bold text-sm text-[#1C1E21]">
                                  {testTitle}
                                </h3>
                                <span className="text-xs font-semibold text-[#167C73] tabular-nums">
                                  {qCount} Q{qCount === 1 ? '' : 's'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#65676B] tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#167C73]" aria-hidden="true" />
                                  {track.durationMinutes} min
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{track.markingScheme.label}</span>
                                {visualCount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{visualCount} diagram{visualCount === 1 ? '' : 's'}</span>
                                  </>
                                )}
                              </div>
                            </div>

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
                              className="w-full py-2 px-3 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-between transition-colors whitespace-nowrap"
                            >
                              <span>
                                {selectedMode === 'exam' ? 'Start Mock' : 'Start Practice'}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        );
                      })}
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
