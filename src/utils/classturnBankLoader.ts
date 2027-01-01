import type {
  BloomsLevel,
  Difficulty,
  DifficultyTier,
  ExamCategoryId,
  ExamTrack,
  McqMedia,
  McqQuestion,
} from '../types/portal';

const INLINE_HTML_RE = /<\/?(?:strong|b|i|em|u|span|br)\b[^>]*>/gi;
const BLOOMS_NORM: Record<string, BloomsLevel> = {
  remember: 'Remember',
  understand: 'Understand',
  apply: 'Apply',
  analyze: 'Analyze',
  analyse: 'Analyze',
  evaluate: 'Evaluate',
  create: 'Create',
};

function stripInlineHtml(raw: string | undefined): string {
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
  svgCount: number;
  chunkCount: number;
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
  totalChunksCompleted: number;
  totalChunksInBook: number;
  totalUniqueSvgs: number;
  blindVerifiedCount: number;
  chapters: BankChapterSummary[];
  dataUrl: string;
  svgsUrl: string;
}

export interface ClassturnBankIndex {
  schemaVersion: string;
  updatedAt: string;
  totalBooks: number;
  totalQuestions: number;
  totalUniqueSvgs: number;
  books: BankBookSummary[];
}

export interface SvgLibraryEntry {
  svg: string;
  diagramId?: string;
  labelMode?: string;
  alt?: string;
  caption?: string;
}

type RawPublicBankQuestion = Omit<McqQuestion, 'questionMedia' | 'explanationMedia'> & {
  questionMedia?: McqMedia | null;
  explanationMedia?: McqMedia | null;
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
    alt: altFallback || entry.alt || 'Original ClassTurn scientific diagram',
    caption: captionFallback || entry.caption,
    diagramId: entry.diagramId,
    labelMode: entry.labelMode,
  };
}

export function questionMatchesTrack(q: McqQuestion, trackId: string): boolean {
  if (trackId.startsWith('ct-bank-') && trackId.endsWith('-full')) {
    const prefix = trackId.slice(0, -4);
    return q.examId === trackId || q.examId.startsWith(prefix);
  }
  return q.examId === trackId;
}

export function buildTracksForBankBook(book: BankBookSummary): ExamTrack[] {
  const tracks: ExamTrack[] = [
    {
      id: `ct-bank-${book.subjectId}-full`,
      categoryId: book.categoryId,
      name: `${book.title} — Full Verified Bank`,
      branch: book.branch,
      code: `CT-${book.slug.toUpperCase().slice(0, 10)}-ALL`,
      description: `Blind-verified, textbook-grounded MCQs with 100% original copyright-free vector SVGs (${book.totalChunksCompleted}/${book.totalChunksInBook} chunks completed, ${book.totalUniqueSvgs} unique diagrams).`,
      durationMinutes: Math.max(15, Math.ceil(book.totalQuestions * 1.0)),
      markingScheme: book.markingScheme,
      subjects: [book.subject],
    },
  ];

  for (const ch of book.chapters) {
    if (ch.questionCount <= 0) continue;
    const cleanChTitle = ch.chapterTitle.replace(new RegExp(`^${ch.chapterCode}\\s*:\\s*`, 'i'), '').trim();
    tracks.push({
      id: `ct-bank-${book.subjectId}-${ch.chapterCode}`,
      categoryId: book.categoryId,
      name: `${book.title} · ${ch.chapterCode}: ${cleanChTitle}`,
      branch: book.branch,
      code: `${book.slug.toUpperCase().slice(0, 6)}-${ch.chapterCode}`,
      description: `${ch.questionCount} blind-verified MCQs across ${ch.chunkCount} chunks with ${ch.svgCount} original SVG diagram reference(s).`,
      durationMinutes: Math.max(8, Math.ceil(ch.questionCount * 1.1)),
      markingScheme: book.markingScheme,
      subjects: [book.subject],
    });
  }
  return tracks;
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
        const questionMedia =
          raw.questionMedia ??
          resolveInlineSvg(
            raw.questionSvgSha1,
            svgMap,
            raw.questionDiagramAlt ?? `${raw.topic} scientific diagram`,
            raw.questionDiagramCaption
          );
        const explanationMedia =
          raw.explanationMedia ??
          resolveInlineSvg(
            raw.explanationSvgSha1,
            svgMap,
            raw.explanationDiagramAlt ?? `${raw.topic} labeled solution diagram`,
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
        const cleanHi = raw.bilingualHi
          ? {
              question: stripInlineHtml(raw.bilingualHi.question),
              options: raw.bilingualHi.options
                ? ([
                    stripInlineHtml(raw.bilingualHi.options[0]),
                    stripInlineHtml(raw.bilingualHi.options[1]),
                    stripInlineHtml(raw.bilingualHi.options[2]),
                    stripInlineHtml(raw.bilingualHi.options[3]),
                  ] as [string, string, string, string])
                : undefined,
              passageBody: raw.bilingualHi.passageBody
                ? stripInlineHtml(raw.bilingualHi.passageBody)
                : undefined,
              explanation: raw.bilingualHi.explanation
                ? stripInlineHtml(raw.bilingualHi.explanation)
                : undefined,
            }
          : undefined;
        const q: McqQuestion = {
          id: raw.id,
          categoryId: raw.categoryId || book.categoryId,
          examId: `ct-bank-${book.subjectId}-${chCode}`,
          examName: raw.examName || book.title,
          branch: raw.branch || book.branch,
          subject: raw.subject || book.subject,
          topic: raw.topic,
          difficulty: norm.difficulty,
          difficultyTier: norm.difficultyTier,
          bloomsLevel: norm.bloomsLevel,
          pyq: raw.pyq,
          format: raw.format,
          question: stripInlineHtml(raw.question),
          questionMedia,
          passage: raw.passage,
          assertionReason: raw.assertionReason,
          matchPairs: raw.matchPairs,
          options: cleanOptions,
          optionMedia: raw.optionMedia,
          correctIndex: raw.correctIndex,
          correctIndices: raw.correctIndices,
          numericalAnswer: raw.numericalAnswer,
          explanation: stripInlineHtml(raw.explanation),
          optionExplanations: cleanOptExp,
          explanationMedia,
          bilingualHi: cleanHi,
          sourceAttribution: raw.sourceAttribution,
          license: raw.license,
          blindVerified: raw.blindVerified,
          bookTitle: raw.bookTitle || book.title,
          chapterTitle: raw.chapterTitle,
          chapterNo: raw.chapterNo,
          chunkId: raw.chunkId,
          diagramId: raw.diagramId,
          schemaVersion: raw.schemaVersion,
          verifiedEvidenceQuote: raw.verifiedEvidenceQuote,
          tags: raw.tags,
        };
        allQuestions.push(q);
      }

      allTracks.push(...buildTracksForBankBook(book));
    }

    return { index, questions: allQuestions, tracks: allTracks };
  } catch (err) {
    return {
      index: null,
      questions: [],
      tracks: [],
      error: err instanceof Error ? err.message : 'Unable to load prepared bank.',
    };
  }
}
