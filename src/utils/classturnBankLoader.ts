import type {
  BloomsLevel,
  Difficulty,
  DifficultyTier,
  ExamCategoryId,
  ExamTrack,
  MatchColumnsBlock,
  McqMedia,
  McqQuestion,
} from '../types/portal';

const INLINE_HTML_RE = /<\/?(?:strong|b|i|em|u|span)\b[^>]*>/gi;
const BOILERPLATE_CAPTION_RE = /original\s+classturn\s+vector\s+svg|copyright-free/i;
const SVG_COPYRIGHT_RE =
  /Original\s+ClassTurn\s+Vector\s+(?:Diagram|SVG)(?:\s*[—–\-]\s*Copyright-Free|\s*\(Copyright-Free\))?/gi;
const BLOOMS_NORM: Record<string, BloomsLevel> = {
  remember: 'Remember',
  understand: 'Understand',
  apply: 'Apply',
  analyze: 'Analyze',
  analyse: 'Analyze',
  evaluate: 'Evaluate',
  create: 'Create',
};

export function brandSvgCopyright(svg: string): string {
  if (!svg) return '';
  return svg
    .replace(SVG_COPYRIGHT_RE, '© ClassTurn')
    .replace(/\bCopyright-Free\b/gi, '© ClassTurn');
}

export function stripInlineHtml(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<table[\s\S]*?<\/table>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(/<\/(?:td|th)>/gi, ' | ')
    .replace(INLINE_HTML_RE, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rarr;/g, '→')
    .replace(/([:.?!\)])\s*(?=\((?:i|ii|iii|iv|v|vi)\)\s)/gi, '$1\n')
    .replace(/([:.?!\)])\s*(?=(?:I|II|III|IV|V)\.\s)/g, '$1\n')
    .replace(
      /([:.?!\)])\s*(?=(?:List[\s\-]*I|List[\s\-]*II|Column[\s\-]*I|Column[\s\-]*II|सूची[\s\-]*I|सूची[\s\-]*II)\b)/gi,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:Statement\s+(?:I|II|1|2)|Assertion\s*\(A\)|Reason\s*\(R\)|कथन\s*(?:I|II|1|2)|अभिकथन\s*\(A\)|कारण\s*\(R\))\s*:)/gi,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:Choose the correct|Select the correct|Which of the above|सही विकल्प चुन))/gi,
      '$1\n'
    )
    .split('\n')
    .map((ln) => ln.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const RIGHT_ORDER_MAP: Record<string, number> = {
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6,
  '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6,
  p: 1, q: 2, r: 3, s: 4, t: 5, u: 6,
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 6,
};

function orderRightItemsNoLeak(items: string[]): string[] {
  if (items.length < 2) return items;
  const parsed = items.map((item, idx) => {
    const m = item.trim().match(/^\(?\s*([ivx]+|\d+|[a-z])\s*[\)\.]\s/i);
    const rank = m ? RIGHT_ORDER_MAP[m[1].toLowerCase()] : undefined;
    return { item, idx, rank };
  });
  if (parsed.every((p) => p.rank !== undefined)) {
    return [...parsed].sort((a, b) => (a.rank! - b.rank!) || (a.idx - b.idx)).map((p) => p.item);
  }
  return items;
}

function stripMatchListFromStem(stem: string): string {
  const m = stem.match(/(?:^|\n)\s*(?:List[\s\-]*I|Column[\s\-]*I)\b/i);
  if (m && m.index !== undefined && m.index > 15) {
    const lead = stem.slice(0, m.index).trim().replace(/:$/, '');
    return lead.endsWith('.') || lead.endsWith('?') || lead.endsWith(':') ? lead : `${lead}.`;
  }
  return stem;
}

function stripAssertionReasonFromStem(stem: string): string {
  const m = stem.match(/(?:^|\n)\s*Assertion\s*\(A\)\s*:/i);
  if (m && m.index !== undefined) {
    const lead = stem.slice(0, m.index).trim();
    return (
      lead ||
      'Given below are two statements: one is labelled as Assertion (A) and the other is labelled as Reason (R). Choose the correct option:'
    );
  }
  return stem;
}

export function stripBoilerplateCaption(caption: string | undefined): string | undefined {
  if (!caption) return undefined;
  const cleaned = stripInlineHtml(caption).trim();
  if (!cleaned || BOILERPLATE_CAPTION_RE.test(cleaned)) return undefined;
  return cleaned;
}

export function normalizeMatchPairs(raw: unknown): MatchColumnsBlock | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw) && raw.length > 0) {
    const leftItems: string[] = [];
    const rightItems: string[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const leftVal = String(rec.list1 ?? rec.left ?? rec.column1 ?? '');
      const rightVal = String(rec.list2 ?? rec.right ?? rec.column2 ?? '');
      leftItems.push(stripInlineHtml(leftVal).trim());
      rightItems.push(stripInlineHtml(rightVal).trim());
    }
    if (leftItems.length === 0 && rightItems.length === 0) return undefined;
    return {
      leftTitle: 'Column I',
      rightTitle: 'Column II',
      leftItems,
      rightItems: orderRightItemsNoLeak(rightItems),
    };
  }
  if (typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    if (Array.isArray(rec.leftItems) && Array.isArray(rec.rightItems)) {
      return {
        leftTitle: stripInlineHtml(String(rec.leftTitle || 'Column I')).trim(),
        rightTitle: stripInlineHtml(String(rec.rightTitle || 'Column II')).trim(),
        leftItems: rec.leftItems.map((x) => stripInlineHtml(String(x ?? '')).trim()),
        rightItems: rec.rightItems.map((x) => stripInlineHtml(String(x ?? '')).trim()),
      };
    }
  }
  return undefined;
}

export function normalizeHindiOptions(rawOpts: unknown): [string, string, string, string] | undefined {
  if (!rawOpts) return undefined;
  let tuple: [string, string, string, string] | undefined;
  if (Array.isArray(rawOpts) && rawOpts.length >= 4) {
    tuple = [
      stripInlineHtml(String(rawOpts[0] ?? '')).trim(),
      stripInlineHtml(String(rawOpts[1] ?? '')).trim(),
      stripInlineHtml(String(rawOpts[2] ?? '')).trim(),
      stripInlineHtml(String(rawOpts[3] ?? '')).trim(),
    ];
  } else if (typeof rawOpts === 'object') {
    const rec = rawOpts as Record<string, unknown>;
    tuple = [
      stripInlineHtml(String(rec.A ?? rec.a ?? '')).trim(),
      stripInlineHtml(String(rec.B ?? rec.b ?? '')).trim(),
      stripInlineHtml(String(rec.C ?? rec.c ?? '')).trim(),
      stripInlineHtml(String(rec.D ?? rec.d ?? '')).trim(),
    ];
  }
  if (!tuple || tuple.every((s) => s.length === 0)) return undefined;
  return tuple;
}

function normalizeBlooms(
  rawBloom: string | undefined,
  rawDiff: string | undefined
): { difficultyTier: DifficultyTier; bloomsLevel: BloomsLevel; difficulty: Difficulty } {
  const bCore = String(rawBloom || '')
    .trim()
    .replace(/^L[1-6]\s*[-:]\s*/i, '')
    .toLowerCase();
  const bloomsLevel: BloomsLevel = BLOOMS_NORM[bCore] ?? 'Understand';
  const dLow = String(rawDiff || '').trim().toLowerCase();
  const difficultyTier: DifficultyTier =
    dLow === 'easy'
      ? 'Easy'
      : dLow === 'hard'
      ? 'Hard'
      : dLow === 'medium'
      ? 'Medium'
      : bloomsLevel === 'Remember' || bloomsLevel === 'Understand'
      ? 'Easy'
      : bloomsLevel === 'Evaluate' || bloomsLevel === 'Create'
      ? 'Hard'
      : 'Medium';
  const difficulty: Difficulty =
    difficultyTier === 'Easy' ? 'Foundation' : difficultyTier === 'Hard' ? 'Advanced' : 'Standard';
  return { difficultyTier, bloomsLevel, difficulty };
}

export const MCQ_SET_SIZE = 20;

export interface BankChapterSummary {
  chapterNo: number;
  chapterCode: string;
  unitSlug?: string;
  unitName?: string;
  chapterTitle: string;
  questionCount: number;
  testSetCount?: number;
  setCounts?: number[];
  svgCount?: number;
}

export interface BankBookSummary {
  subjectId: string;
  slug: string;
  title: string;
  categoryId: ExamCategoryId;
  secondaryCategoryIds?: ExamCategoryId[];
  branch: string;
  subject: string;
  examTags: string[];
  markingScheme: { correctMarks: number; wrongPenalty: number; label: string };
  totalQuestions: number;
  totalUnits?: number;
  totalTestSets?: number;
  totalUniqueSvgs?: number;
  blindVerifiedCount?: number;
  chapters: BankChapterSummary[];
  dataUrl: string;
  svgsUrl: string;
  setsBaseUrl?: string;
}

export interface UnitTestSet {
  id: string;
  subjectId: string;
  unitSlug: string;
  unitName: string;
  setNumber: number;
  totalSetsInUnit: number;
  label: string;
  durationMinutes: number;
  questionIds: string[];
  questions: McqQuestion[];
}

export interface SubjectUnitGroup {
  subjectId: string;
  unitSlug: string;
  unitName: string;
  orderNo: number;
  totalQuestions: number;
  sets: UnitTestSet[];
}

export interface ClassturnBankIndex {
  schemaVersion: string;
  updatedAt: string;
  totalBooks: number;
  totalQuestions: number;
  totalUniqueSvgs?: number;
  books: BankBookSummary[];
}

export interface SvgLibraryEntry {
  svg: string;
  diagramId?: string;
  labelMode?: string;
  alt?: string;
  caption?: string;
}

export type RawPublicBankQuestion = Omit<McqQuestion, 'questionMedia' | 'explanationMedia' | 'matchPairs' | 'bilingualHi'> & {
  questionMedia?: McqMedia | null;
  explanationMedia?: McqMedia | null;
  matchPairs?: unknown;
  bilingualHi?: {
    question?: string;
    options?: unknown;
    passageBody?: string;
    explanation?: string;
  };
  questionSvgSha1?: string;
  questionDiagramAlt?: string;
  questionDiagramCaption?: string;
  explanationSvgSha1?: string;
  explanationDiagramAlt?: string;
  explanationDiagramCaption?: string;
};

export interface LoadedClassturnBank {
  index: ClassturnBankIndex | null;
  questions: McqQuestion[];
  tracks: ExamTrack[];
  error?: string;
}

function resolveInlineSvg(
  sha1: string | undefined,
  svgMap: Record<string, SvgLibraryEntry>,
  altFallback: string,
  captionFallback?: string
): McqMedia | undefined {
  if (!sha1) return undefined;
  const entry = svgMap[sha1];
  if (!entry || !entry.svg) return undefined;
  return {
    type: 'inline-svg',
    svg: brandSvgCopyright(entry.svg),
    alt: altFallback || entry.alt || 'Diagram',
    caption: stripBoilerplateCaption(captionFallback ?? entry.caption),
    diagramId: entry.diagramId,
    labelMode: entry.labelMode,
  };
}

export function slugifyUnitName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unit';
}

export function cleanChapterTitle(chapterTitle: string, chapterCode: string): string {
  const cleaned = chapterTitle
    .replace(new RegExp(`^${chapterCode}\\s*[:\\-–—]\\s*`, 'i'), '')
    .replace(/^CH\d+\s*[:\-–—]\s*/i, '')
    .replace(/\s*\(Part\s*\d+\)\s*$/i, '')
    .trim();
  if (/^unit introductions\s*(?:&|and)\s*scientist biographies$/i.test(cleaned)) {
    return 'Introduction & Scientist Biographies';
  }
  return cleaned;
}

export function questionMatchesTrack(
  q: McqQuestion,
  trackOrId: string | Pick<ExamTrack, 'id' | 'questionIds'>
): boolean {
  if (typeof trackOrId !== 'string') {
    if (trackOrId.questionIds && trackOrId.questionIds.length > 0) {
      return trackOrId.questionIds.includes(q.id);
    }
    return questionMatchesTrack(q, trackOrId.id);
  }
  if (trackOrId.startsWith('ct-bank-') && trackOrId.endsWith('-full')) {
    const prefix = trackOrId.slice(0, -4);
    return q.examId === trackOrId || q.examId.startsWith(prefix);
  }
  return q.examId === trackOrId;
}

export function buildUnitTestSetsForBook(
  book: BankBookSummary,
  bookQuestions: McqQuestion[],
  setSize: number = MCQ_SET_SIZE
): SubjectUnitGroup[] {
  const safeSize = Math.max(1, Math.floor(setSize));
  const grouped = new Map<
    string,
    { unitName: string; unitSlug: string; orderNo: number; questions: McqQuestion[] }
  >();

  for (const q of bookQuestions) {
    const chCode = `CH${String(q.chapterNo ?? 0).padStart(2, '0')}`;
    const unitName = cleanChapterTitle(q.unitName || q.chapterTitle || book.subject, chCode) || book.subject;
    const unitSlug = slugifyUnitName(unitName);
    const orderNo = typeof q.chapterNo === 'number' ? q.chapterNo : 999;
    const existing = grouped.get(unitSlug);
    if (existing) {
      existing.questions.push(q);
      if (orderNo < existing.orderNo) existing.orderNo = orderNo;
    } else {
      grouped.set(unitSlug, { unitName, unitSlug, orderNo, questions: [q] });
    }
  }

  const orderedGroups = Array.from(grouped.values()).sort((a, b) =>
    a.orderNo !== b.orderNo ? a.orderNo - b.orderNo : a.unitName.localeCompare(b.unitName)
  );

  return orderedGroups.map((g) => {
    const totalSets = Math.ceil(g.questions.length / safeSize);
    const sets: UnitTestSet[] = [];
    for (let i = 0; i < totalSets; i += 1) {
      const slice = g.questions.slice(i * safeSize, (i + 1) * safeSize);
      const setNo = i + 1;
      sets.push({
        id: `ct-set-${book.subjectId}-${g.unitSlug}-t${setNo}`,
        subjectId: book.subjectId,
        unitSlug: g.unitSlug,
        unitName: g.unitName,
        setNumber: setNo,
        totalSetsInUnit: totalSets,
        label: `Test ${setNo} (${slice.length} Q${slice.length === 1 ? '' : 's'})`,
        durationMinutes: Math.max(8, Math.ceil(slice.length * 1.0)),
        questionIds: slice.map((item) => item.id),
        questions: slice,
      });
    }
    return {
      subjectId: book.subjectId,
      unitSlug: g.unitSlug,
      unitName: g.unitName,
      orderNo: g.orderNo,
      totalQuestions: g.questions.length,
      sets,
    };
  });
}

export function buildTracksForBankBook(
  book: BankBookSummary,
  bookQuestions: McqQuestion[] = []
): ExamTrack[] {
  const setsBase = book.setsBaseUrl || `./data/sets/${book.subjectId}`;
  const unitGroups = buildUnitTestSetsForBook(book, bookQuestions, MCQ_SET_SIZE);
  if (unitGroups.length > 0) {
    const tracks: ExamTrack[] = [];
    for (const unit of unitGroups) {
      for (const testSet of unit.sets) {
        tracks.push({
          id: testSet.id,
          categoryId: book.categoryId,
          name: `${book.title} · ${unit.unitName} — Test ${testSet.setNumber}`,
          branch: book.branch,
          code: unit.unitName,
          description: `${testSet.questions.length} Question${testSet.questions.length === 1 ? '' : 's'} · Set ${testSet.setNumber} of ${testSet.totalSetsInUnit}`,
          durationMinutes: testSet.durationMinutes,
          markingScheme: book.markingScheme,
          subjects: [book.subject],
          unitName: unit.unitName,
          unitSlug: unit.unitSlug,
          subjectId: book.subjectId,
          setNumber: testSet.setNumber,
          totalSetsInUnit: testSet.totalSetsInUnit,
          questionCount: testSet.questions.length,
          setUrl: `${setsBase}/${unit.unitSlug}/t${testSet.setNumber}.json`,
          questionIds: testSet.questionIds,
        });
      }
    }
    return tracks;
  }

  // Metadata-only fast path (zero full-book download needed!)
  const tracks: ExamTrack[] = [];
  for (const ch of book.chapters.filter((c) => c.questionCount > 0)) {
    const unitName = cleanChapterTitle(ch.unitName || ch.chapterTitle, ch.chapterCode) || book.subject;
    const unitSlug = ch.unitSlug || slugifyUnitName(unitName);
    const fallbackCount = Math.ceil(ch.questionCount / MCQ_SET_SIZE);
    const counts: number[] =
      Array.isArray(ch.setCounts) && ch.setCounts.length > 0
        ? ch.setCounts
        : Array.from({ length: fallbackCount }, (_v, i) =>
            i < fallbackCount - 1 ? MCQ_SET_SIZE : ch.questionCount - (fallbackCount - 1) * MCQ_SET_SIZE
          );
    const totalSets = counts.length;
    for (let i = 0; i < totalSets; i += 1) {
      const s = i + 1;
      const qCount = counts[i];
      tracks.push({
        id: `ct-set-${book.subjectId}-${unitSlug}-t${s}`,
        categoryId: book.categoryId,
        name: `${book.title} · ${unitName} — Test ${s}`,
        branch: book.branch,
        code: unitName,
        description: `${qCount} Question${qCount === 1 ? '' : 's'} · Set ${s} of ${totalSets}`,
        durationMinutes: Math.max(8, Math.ceil(qCount * 1.0)),
        markingScheme: book.markingScheme,
        subjects: [book.subject],
        unitName,
        unitSlug,
        subjectId: book.subjectId,
        setNumber: s,
        totalSetsInUnit: totalSets,
        questionCount: qCount,
        setUrl: `${setsBase}/${unitSlug}/t${s}.json`,
      });
    }
  }
  return tracks;
}

export function normalizePublicBankQuestion(
  raw: RawPublicBankQuestion,
  book: Pick<BankBookSummary, 'subjectId' | 'title' | 'categoryId' | 'branch' | 'subject'>,
  svgMap: Record<string, SvgLibraryEntry>
): McqQuestion {
  const rawQuestionMedia = raw.questionMedia
    ? raw.questionMedia.type === 'inline-svg'
      ? { ...raw.questionMedia, caption: stripBoilerplateCaption(raw.questionMedia.caption) }
      : raw.questionMedia
    : undefined;
  const questionMedia =
    rawQuestionMedia ??
    resolveInlineSvg(
      raw.questionSvgSha1,
      svgMap,
      raw.questionDiagramAlt ?? `${raw.topic} diagram`,
      raw.questionDiagramCaption
    );

  const rawExplanationMedia = raw.explanationMedia
    ? raw.explanationMedia.type === 'inline-svg'
      ? { ...raw.explanationMedia, caption: stripBoilerplateCaption(raw.explanationMedia.caption) }
      : raw.explanationMedia
    : undefined;
  const explanationMedia =
    rawExplanationMedia ??
    resolveInlineSvg(
      raw.explanationSvgSha1,
      svgMap,
      raw.explanationDiagramAlt ?? `${raw.topic} solution diagram`,
      raw.explanationDiagramCaption
    );

  const chCode = `CH${String(raw.chapterNo ?? 0).padStart(2, '0')}`;
  const norm = normalizeBlooms(raw.bloomsLevel, raw.difficultyTier);
  const cleanOptions: [string, string, string, string] = [
    stripInlineHtml(raw.options[0]),
    stripInlineHtml(raw.options[1]),
    stripInlineHtml(raw.options[2]),
    stripInlineHtml(raw.options[3]),
  ];
  const cleanOptExp: [string, string, string, string] | undefined = raw.optionExplanations
    ? [
        stripInlineHtml(raw.optionExplanations[0]),
        stripInlineHtml(raw.optionExplanations[1]),
        stripInlineHtml(raw.optionExplanations[2]),
        stripInlineHtml(raw.optionExplanations[3]),
      ]
    : undefined;
  const normHiOpts = raw.bilingualHi ? normalizeHindiOptions(raw.bilingualHi.options) : undefined;
  const cleanHi = raw.bilingualHi
    ? {
        question: stripInlineHtml(raw.bilingualHi.question),
        options: normHiOpts,
        passageBody: raw.bilingualHi.passageBody
          ? stripInlineHtml(raw.bilingualHi.passageBody)
          : undefined,
        explanation: raw.bilingualHi.explanation
          ? stripInlineHtml(raw.bilingualHi.explanation)
          : undefined,
      }
    : undefined;

  const cleanMatchPairs = normalizeMatchPairs(raw.matchPairs);
  const cleanAR = raw.assertionReason
    ? {
        assertion: stripInlineHtml(raw.assertionReason.assertion),
        reason: stripInlineHtml(raw.assertionReason.reason),
      }
    : undefined;
  let cleanQuestion = stripInlineHtml(raw.question);
  if (cleanMatchPairs) {
    cleanQuestion = stripMatchListFromStem(cleanQuestion);
  }
  if (cleanAR?.assertion && cleanAR?.reason) {
    cleanQuestion = stripAssertionReasonFromStem(cleanQuestion);
  }
  const cleanChapterTitleVal = raw.unitName || raw.chapterTitle
    ? cleanChapterTitle(stripInlineHtml(raw.unitName || raw.chapterTitle || ''), chCode)
    : undefined;
  const unitSlug = cleanChapterTitleVal ? slugifyUnitName(cleanChapterTitleVal) : chCode.toLowerCase();

  return {
    id: raw.id,
    categoryId: raw.categoryId || book.categoryId,
    examId: `ct-bank-${book.subjectId}-UNIT_${unitSlug}`,
    examName: raw.examName || book.title,
    branch: raw.branch || book.branch,
    subject: raw.subject || book.subject,
    topic: stripInlineHtml(raw.topic),
    difficulty: norm.difficulty,
    difficultyTier: norm.difficultyTier,
    bloomsLevel: norm.bloomsLevel,
    pyq:
      raw.pyq && raw.pyq.askedPreviously === true && raw.pyq.examTag
        ? raw.pyq
        : { askedPreviously: false },
    format: raw.format,
    question: cleanQuestion,
    questionMedia,
    passage: raw.passage,
    assertionReason: cleanAR,
    matchPairs: cleanMatchPairs,
    options: cleanOptions,
    optionMedia: raw.optionMedia,
    correctIndex: raw.correctIndex,
    correctIndices: raw.correctIndices,
    numericalAnswer: raw.numericalAnswer,
    explanation: stripInlineHtml(raw.explanation),
    optionExplanations: cleanOptExp,
    explanationMedia,
    bilingualHi: cleanHi,
    sourceAttribution: raw.sourceAttribution || book.title,
    license: raw.license || '',
    bookTitle: raw.bookTitle || book.title,
    unitName: cleanChapterTitleVal,
    chapterTitle: cleanChapterTitleVal,
    chapterNo: raw.chapterNo,
    tags: raw.tags,
  };
}

const setCache = new Map<string, McqQuestion[]>();
const bookCache = new Map<string, McqQuestion[]>();

export async function loadClassturnBankIndex(): Promise<{
  index: ClassturnBankIndex | null;
  tracks: ExamTrack[];
  error?: string;
}> {
  const cacheBust = `?v=${Math.floor(Date.now() / 30000)}`;
  try {
    const idxResp = await fetch(`./data/classturn_bank_index.json${cacheBust}`, {
      cache: 'no-cache',
    });
    if (!idxResp.ok) {
      return { index: null, tracks: [] };
    }
    const index = (await idxResp.json()) as ClassturnBankIndex;
    if (!index || !Array.isArray(index.books) || index.books.length === 0) {
      return { index: index ?? null, tracks: [] };
    }
    const tracks: ExamTrack[] = [];
    for (const book of index.books) {
      tracks.push(...buildTracksForBankBook(book));
    }
    return { index, tracks };
  } catch (err) {
    return {
      index: null,
      tracks: [],
      error: err instanceof Error ? err.message : 'Unable to load question bank index.',
    };
  }
}

export async function loadBookQuestions(
  book: BankBookSummary,
  versionTag?: string
): Promise<McqQuestion[]> {
  const cacheKey = `${book.subjectId}:${versionTag || '1'}`;
  const cached = bookCache.get(cacheKey);
  if (cached) return cached;

  const qs = versionTag ? `?v=${encodeURIComponent(versionTag)}` : '';
  const [qResp, svgResp] = await Promise.all([
    fetch(`${book.dataUrl}${qs}`),
    fetch(`${book.svgsUrl}${qs}`),
  ]);
  if (!qResp.ok) return [];
  const rawQuestions = (await qResp.json()) as RawPublicBankQuestion[];
  const svgMap: Record<string, SvgLibraryEntry> = svgResp.ok
    ? ((await svgResp.json()) as Record<string, SvgLibraryEntry>)
    : {};
  const normalized = rawQuestions.map((raw) => normalizePublicBankQuestion(raw, book, svgMap));
  bookCache.set(cacheKey, normalized);
  return normalized;
}

export async function loadTestSetPayload(
  book: BankBookSummary,
  track: ExamTrack,
  versionTag?: string
): Promise<McqQuestion[]> {
  const cacheKey = `${track.id}:${versionTag || '1'}`;
  const cached = setCache.get(cacheKey);
  if (cached) return cached;

  if (track.setUrl) {
    const qs = versionTag ? `?v=${encodeURIComponent(versionTag)}` : '';
    try {
      const resp = await fetch(`${track.setUrl}${qs}`);
      if (resp.ok) {
        const payload = (await resp.json()) as {
          questions?: RawPublicBankQuestion[];
          svgs?: Record<string, SvgLibraryEntry>;
        };
        const rawQs = Array.isArray(payload.questions) ? payload.questions : [];
        const svgMap = payload.svgs ?? {};
        const normalized = rawQs.map((raw) => normalizePublicBankQuestion(raw, book, svgMap));
        setCache.set(cacheKey, normalized);
        return normalized;
      }
    } catch {
      // fall through to book-level fallback
    }
  }

  // Fallback only if tiny set file is unavailable
  const bookQs = await loadBookQuestions(book, versionTag);
  const matching = bookQs.filter((q) => {
    if (track.questionIds && track.questionIds.length > 0) {
      return track.questionIds.includes(q.id);
    }
    if (track.unitSlug) {
      return q.examId === `ct-bank-${book.subjectId}-UNIT_${track.unitSlug}`;
    }
    return true;
  });
  if (track.setNumber && (!track.questionIds || track.questionIds.length === 0)) {
    const start = (track.setNumber - 1) * MCQ_SET_SIZE;
    const slice = matching.slice(start, start + MCQ_SET_SIZE);
    setCache.set(cacheKey, slice);
    return slice;
  }
  setCache.set(cacheKey, matching);
  return matching;
}

export async function loadClassturnPreparedBank(): Promise<LoadedClassturnBank> {
  const { index, tracks, error } = await loadClassturnBankIndex();
  if (!index || index.books.length === 0) {
    return { index, questions: [], tracks, error };
  }
  const allQuestions: McqQuestion[] = [];
  const allTracks: ExamTrack[] = [];
  for (const book of index.books) {
    const bookQs = await loadBookQuestions(book, index.updatedAt);
    allQuestions.push(...bookQs);
    allTracks.push(...buildTracksForBankBook(book, bookQs));
  }
  return { index, questions: allQuestions, tracks: allTracks };
}
