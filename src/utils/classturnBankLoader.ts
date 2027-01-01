import type { ExamCategoryId, ExamTrack, McqMedia, McqQuestion } from '../types/portal';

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
    tracks.push({
      id: `ct-bank-${book.subjectId}-${ch.chapterCode}`,
      categoryId: book.categoryId,
      name: `${book.title} · ${ch.chapterCode}: ${ch.chapterTitle}`,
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
        const q: McqQuestion = {
          id: raw.id,
          categoryId: raw.categoryId || book.categoryId,
          examId: `ct-bank-${book.subjectId}-${chCode}`,
          examName: raw.examName || book.title,
          branch: raw.branch || book.branch,
          subject: raw.subject || book.subject,
          topic: raw.topic,
          difficulty: raw.difficulty,
          difficultyTier: raw.difficultyTier,
          bloomsLevel: raw.bloomsLevel,
          pyq: raw.pyq,
          format: raw.format,
          question: raw.question,
          questionMedia,
          passage: raw.passage,
          assertionReason: raw.assertionReason,
          matchPairs: raw.matchPairs,
          options: raw.options,
          optionMedia: raw.optionMedia,
          correctIndex: raw.correctIndex,
          correctIndices: raw.correctIndices,
          numericalAnswer: raw.numericalAnswer,
          explanation: raw.explanation,
          optionExplanations: raw.optionExplanations,
          explanationMedia,
          bilingualHi: raw.bilingualHi,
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
