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

const INLINE_HTML_RE = /<\/?(?:strong|b|i|em|u|span|br)\b[^>]*>/gi;
const BOILERPLATE_CAPTION_RE = /original\s+classturn\s+vector\s+svg|copyright-free/i;
const BLOOMS_NORM: Record<string, BloomsLevel> = {
  remember: 'Remember',
  understand: 'Understand',
  apply: 'Apply',
  analyze: 'Analyze',
  analyse: 'Analyze',
  evaluate: 'Evaluate',
  create: 'Create',
};

export function stripInlineHtml(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(INLINE_HTML_RE, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rarr;/g, '→');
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
      rightItems,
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

export interface BankChapterSummary {
  chapterNo: number;
  chapterCode: string;
  chapterTitle: string;
  questionCount: number;
  svgCount?: number;
  chunkCount?: number;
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
  totalChunksCompleted?: number;
  totalChunksInBook?: number;
  totalUniqueSvgs?: number;
  blindVerifiedCount?: number;
  chapters: BankChapterSummary[];
  dataUrl: string;
  svgsUrl: string;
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
    svg: entry.svg,
    alt: altFallback || entry.alt || 'Diagram',
    caption: stripBoilerplateCaption(captionFallback ?? entry.caption),
    diagramId: entry.diagramId,
    labelMode: entry.labelMode,
  };
}

export function cleanChapterTitle(chapterTitle: string, chapterCode: string): string {
  return chapterTitle
    .replace(new RegExp(`^${chapterCode}\\s*[:\\-–]\\s*`, 'i'), '')
    .trim();
}

export function questionMatchesTrack(q: McqQuestion, trackId: string): boolean {
  if (trackId.startsWith('ct-bank-') && trackId.endsWith('-full')) {
    const prefix = trackId.slice(0, -4);
    return q.examId === trackId || q.examId.startsWith(prefix);
  }
  return q.examId === trackId;
}

export function buildTracksForBankBook(book: BankBookSummary): ExamTrack[] {
  const activeChapters = book.chapters.filter((c) => c.questionCount > 0);
  const tracks: ExamTrack[] = [
    {
      id: `ct-bank-${book.subjectId}-full`,
      categoryId: book.categoryId,
      name: book.title,
      branch: book.branch,
      code: book.subject,
      description: `All ${book.totalQuestions} questions across ${activeChapters.length} chapter${activeChapters.length === 1 ? '' : 's'}`,
      durationMinutes: Math.max(15, Math.ceil(book.totalQuestions * 1.0)),
      markingScheme: book.markingScheme,
      subjects: [book.subject],
    },
  ];

  for (const ch of activeChapters) {
    const cleanTitle = cleanChapterTitle(ch.chapterTitle, ch.chapterCode);
    const chLabel = ch.chapterNo > 0 ? `Ch ${ch.chapterNo}` : 'Overview';
    tracks.push({
      id: `ct-bank-${book.subjectId}-${ch.chapterCode}`,
      categoryId: book.categoryId,
      name: cleanTitle ? `${book.title} · ${chLabel}: ${cleanTitle}` : `${book.title} · ${chLabel}`,
      branch: book.branch,
      code: chLabel,
      description: `${ch.questionCount} question${ch.questionCount === 1 ? '' : 's'}`,
      durationMinutes: Math.max(8, Math.ceil(ch.questionCount * 1.1)),
      markingScheme: book.markingScheme,
      subjects: [book.subject],
    });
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
  const cleanChapterTitleVal = raw.chapterTitle
    ? cleanChapterTitle(stripInlineHtml(raw.chapterTitle), chCode)
    : undefined;

  return {
    id: raw.id,
    categoryId: raw.categoryId || book.categoryId,
    examId: `ct-bank-${book.subjectId}-${chCode}`,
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
    question: stripInlineHtml(raw.question),
    questionMedia,
    passage: raw.passage,
    assertionReason: raw.assertionReason
      ? {
          assertion: stripInlineHtml(raw.assertionReason.assertion),
          reason: stripInlineHtml(raw.assertionReason.reason),
        }
      : undefined,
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
    chapterTitle: cleanChapterTitleVal,
    chapterNo: raw.chapterNo,
    tags: raw.tags,
  };
}

export async function loadClassturnPreparedBank(): Promise<LoadedClassturnBank> {
  const cacheBust = `?v=${Math.floor(Date.now() / 30000)}`;
  try {
    const idxResp = await fetch(`./data/classturn_bank_index.json${cacheBust}`, {
      cache: 'no-cache',
    });
    if (!idxResp.ok) {
      return { index: null, questions: [], tracks: [] };
    }
    const index = (await idxResp.json()) as ClassturnBankIndex;
    if (!index || !Array.isArray(index.books) || index.books.length === 0) {
      return { index: index ?? null, questions: [], tracks: [] };
    }

    const allQuestions: McqQuestion[] = [];
    const allTracks: ExamTrack[] = [];

    for (const book of index.books) {
      const [qResp, svgResp] = await Promise.all([
        fetch(`${book.dataUrl}${cacheBust}`, { cache: 'no-cache' }),
        fetch(`${book.svgsUrl}${cacheBust}`, { cache: 'no-cache' }),
      ]);
      if (!qResp.ok) continue;
      const rawQuestions = (await qResp.json()) as RawPublicBankQuestion[];
      const svgMap: Record<string, SvgLibraryEntry> = svgResp.ok
        ? ((await svgResp.json()) as Record<string, SvgLibraryEntry>)
        : {};

      for (const raw of rawQuestions) {
        allQuestions.push(normalizePublicBankQuestion(raw, book, svgMap));
      }

      allTracks.push(...buildTracksForBankBook(book));
    }

    return { index, questions: allQuestions, tracks: allTracks };
  } catch (err) {
    return {
      index: null,
      questions: [],
      tracks: [],
      error: err instanceof Error ? err.message : 'Unable to load question bank.',
    };
  }
}
