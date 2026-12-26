import type {
  ExamCategory,
  ExamCategoryId,
  ExamTrack,
  McqQuestion,
  UniformMcqBatchPayload,
  UniformMcqRecord,
} from '../types/portal';
import { escapeCsvCell } from './examEngine';
import {
  classifyQuestionBlooms,
  formatPyqLabel,
  getQuestionPyqInfo,
  hasQuestionVisualMedia,
} from './bloomsTaxonomy';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function toUniformMcqRecord(q: McqQuestion): UniformMcqRecord {
  const commercialCleared = !q.license.toLowerCase().includes('nc');
  const blooms = classifyQuestionBlooms(q);
  const pyq = getQuestionPyqInfo(q);
  return {
    id: q.id,
    categoryId: q.categoryId,
    examId: q.examId,
    examName: q.examName,
    branch: q.branch,
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    difficultyTier: blooms.difficultyTier,
    bloomsLevel: blooms.bloomsLevel,
    pyq,
    hasVisualMedia: hasQuestionVisualMedia(q),
    question: q.question,
    options: {
      A: q.options[0],
      B: q.options[1],
      C: q.options[2],
      D: q.options[3],
    },
    correctOption: LETTERS[q.correctIndex],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    sourceAttribution: q.sourceAttribution,
    license: q.license,
    commercialCleared,
  };
}

export function fromUniformMcqRecord(rec: UniformMcqRecord): McqQuestion {
  const options: [string, string, string, string] = [
    rec.options.A,
    rec.options.B,
    rec.options.C,
    rec.options.D,
  ];
  const idx =
    typeof rec.correctIndex === 'number' && rec.correctIndex >= 0 && rec.correctIndex <= 3
      ? (rec.correctIndex as 0 | 1 | 2 | 3)
      : (Math.max(0, LETTERS.indexOf(rec.correctOption)) as 0 | 1 | 2 | 3);

  return {
    id: rec.id,
    categoryId: rec.categoryId,
    examId: rec.examId,
    examName: rec.examName,
    branch: rec.branch,
    subject: rec.subject,
    topic: rec.topic,
    difficulty: rec.difficulty,
    difficultyTier: rec.difficultyTier,
    bloomsLevel: rec.bloomsLevel,
    pyq: rec.pyq,
    question: rec.question,
    options,
    correctIndex: idx,
    explanation: rec.explanation,
    sourceAttribution: rec.sourceAttribution,
    license: rec.license,
  };
}

export interface ExtraBatchDefinition {
  batchNumber: number;
  batchId: string;
  fileName: string;
  title: string;
  categoryId: ExamCategoryId;
  categoryName: string;
  targetExams: string[];
  markingScheme: { correctMarks: number; wrongPenalty: number; label: string };
  durationMinutes: number;
  questions: McqQuestion[];
}

const COMMERCIAL_NOTICE =
  'Commercially cleared open-license MCQ batch (MIT / Apache-2.0 / CC0 / CC-BY 4.0 / CC-BY-SA 4.0). Retain per-question sourceAttribution and license fields.';

export function buildUniformExamBatches(
  categories: ExamCategory[],
  tracks: ExamTrack[],
  questions: McqQuestion[]
): UniformMcqBatchPayload[] {
  const now = new Date().toISOString();

  return categories.map((cat, idx) => {
    const batchNumber = idx + 1;
    const padded = String(batchNumber).padStart(2, '0');
    const catQuestions = questions.filter((q) => q.categoryId === cat.id);
    const defaultTrack = tracks.find((t) => t.categoryId === cat.id);
    const slug = cat.id.replace(/[^a-z0-9-]/gi, '-');

    return {
      schemaVersion: 'classturn-mcq-v1',
      batchNumber,
      batchId: `batch-${padded}-${slug}`,
      fileName: `Batch_${padded}_${slug}_uniform_mcqs.json`,
      title: `Batch ${padded}: ${cat.name}`,
      categoryId: cat.id,
      categoryName: cat.name,
      targetExams: cat.targetExams,
      markingScheme: defaultTrack?.markingScheme ?? {
        correctMarks: 2,
        wrongPenalty: 0.5,
        label: '+2 / -0.50',
      },
      durationMinutes: Math.max(15, Math.ceil(catQuestions.length * 1.2)),
      questionCount: catQuestions.length,
      commercialNotice: COMMERCIAL_NOTICE,
      generatedAt: now,
      questions: catQuestions.map(toUniformMcqRecord),
    };
  });
}

export function buildAllUniformExamBatches(
  categories: ExamCategory[],
  tracks: ExamTrack[],
  coreQuestions: McqQuestion[],
  extraBatchDefs: ExtraBatchDefinition[],
  liveBatches: UniformMcqBatchPayload[] = []
): UniformMcqBatchPayload[] {
  const now = new Date().toISOString();
  const extraIds = new Set(extraBatchDefs.flatMap((def) => def.questions.map((q) => q.id)));
  const filteredCore = coreQuestions.filter((q) => !extraIds.has(q.id));

  const primaryBatches = buildUniformExamBatches(categories, tracks, filteredCore);

  const secondaryBatches: UniformMcqBatchPayload[] = extraBatchDefs.map((def, idx) => {
    const batchNumber = primaryBatches.length + idx + 1;
    const padded = String(batchNumber).padStart(2, '0');
    const cleanSlug = def.batchId.replace(/^batch-\d+-/, '');
    const cleanTitle = def.title.replace(/^Batch\s+\d+:\s*/i, '');
    return {
      schemaVersion: 'classturn-mcq-v1',
      batchNumber,
      batchId: `batch-${padded}-${cleanSlug}`,
      fileName: `Batch_${padded}_${cleanSlug}_uniform_mcqs.json`,
      title: `Batch ${padded}: ${cleanTitle}`,
      categoryId: def.categoryId,
      categoryName: def.categoryName,
      targetExams: def.targetExams,
      markingScheme: def.markingScheme,
      durationMinutes: def.durationMinutes,
      questionCount: def.questions.length,
      commercialNotice: COMMERCIAL_NOTICE,
      generatedAt: now,
      questions: def.questions.map(toUniformMcqRecord),
    };
  });

  return [...primaryBatches, ...secondaryBatches, ...liveBatches];
}

export function createLiveUniformBatchPayload(params: {
  batchNumber: number;
  subjectLabel: string;
  subjectSlug: string;
  categoryId: ExamCategoryId;
  targetExams: string[];
  questions: McqQuestion[];
}): UniformMcqBatchPayload {
  const padded = String(params.batchNumber).padStart(2, '0');
  const slug = params.subjectSlug.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return {
    schemaVersion: 'classturn-mcq-v1',
    batchNumber: params.batchNumber,
    batchId: `batch-${padded}-live-${slug}`,
    fileName: `Batch_${padded}_live_${slug}_uniform_mcqs.json`,
    title: `Batch ${padded}: Live ${params.subjectLabel} (OpenTDB)`,
    categoryId: params.categoryId,
    categoryName: `Live ${params.subjectLabel}`,
    targetExams: params.targetExams,
    markingScheme: { correctMarks: 2, wrongPenalty: 0.5, label: '+2 / -0.50' },
    durationMinutes: Math.max(15, Math.ceil(params.questions.length * 1.2)),
    questionCount: params.questions.length,
    commercialNotice:
      'Live gathered open-license MCQ batch from Open Trivia Database (CC-BY-SA 4.0). Retain per-question sourceAttribution and license fields.',
    generatedAt: new Date().toISOString(),
    questions: params.questions.map(toUniformMcqRecord),
  };
}

export function serializeUniformBatchToCsv(batch: UniformMcqBatchPayload): string {
  const headers = [
    'Batch_ID',
    'Question_ID',
    'Exam_Category',
    'Exam_Name',
    'Branch',
    'Subject',
    'Topic',
    'Difficulty_Tier',
    'Blooms_Level',
    'Previously_Asked',
    'Marking_Scheme',
    'Question',
    'Option_A',
    'Option_B',
    'Option_C',
    'Option_D',
    'Correct_Option',
    'Explanation',
    'Source_Attribution',
    'License',
    'Commercial_Cleared',
  ];

  const rows = batch.questions.map((q) =>
    [
      batch.batchId,
      q.id,
      batch.categoryName,
      q.examName,
      q.branch,
      q.subject,
      q.topic,
      q.difficultyTier ?? 'Medium',
      q.bloomsLevel ?? 'Apply',
      q.pyq ? formatPyqLabel(q.pyq) : 'Practice Item',
      batch.markingScheme.label,
      q.question,
      q.options.A,
      q.options.B,
      q.options.C,
      q.options.D,
      q.correctOption,
      q.explanation,
      q.sourceAttribution,
      q.license,
      q.commercialCleared ? 'YES' : 'VERIFY',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function parseUniformBatchFile(rawJson: string): {
  ok: boolean;
  batchTitle?: string;
  questions: McqQuestion[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.schemaVersion === 'classturn-mcq-v1' &&
      Array.isArray(parsed.questions)
    ) {
      const questions = (parsed.questions as UniformMcqRecord[])
        .filter((q) => q && typeof q.question === 'string' && q.options && q.options.A)
        .map(fromUniformMcqRecord);
      if (questions.length === 0) {
        return { ok: false, questions: [], error: 'Uniform batch file contained zero valid MCQs.' };
      }
      return {
        ok: true,
        batchTitle: typeof parsed.title === 'string' ? parsed.title : 'Loaded Drive Batch',
        questions,
      };
    }
    return {
      ok: false,
      questions: [],
      error: 'File does not match classturn-mcq-v1 uniform batch schema.',
    };
  } catch {
    return { ok: false, questions: [], error: 'Could not parse JSON file from Google Drive.' };
  }
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&rsquo;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&times;/g, '×');
}

export interface OpenTdbItem {
  category: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

export function convertOpenTdbToUniformQuestions(
  items: OpenTdbItem[],
  batchTag: string
): McqQuestion[] {
  const result: McqQuestion[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || !Array.isArray(item.incorrect_answers) || item.incorrect_answers.length !== 3) {
      continue;
    }
    const correct = decodeHtmlEntities(item.correct_answer);
    const wrongs = item.incorrect_answers.map(decodeHtmlEntities);
    // Deterministic insertion index based on item index so uniform batch order is stable
    const correctIndex = (i % 4) as 0 | 1 | 2 | 3;
    const opts = [...wrongs];
    opts.splice(correctIndex, 0, correct);

    const lowerCat = item.category.toLowerCase();
    let categoryId: ExamCategoryId = 'ssc-railways';
    let examId = 'ssc-cgl-tier1';
    let examName = 'SSC & RRB Live Open GK Batch';
    let subject = 'General Awareness';

    if (lowerCat.includes('science') || lowerCat.includes('nature') || lowerCat.includes('math')) {
      categoryId = 'ssc-railways';
      examId = 'rrb-ntpc-alp';
      examName = 'RRB & SSC General Science Live Batch';
      subject = 'General Science';
    } else if (lowerCat.includes('computer')) {
      categoryId = 'gate';
      examId = 'gate-cse';
      examName = 'GATE & Banking Computer Awareness Live Batch';
      subject = 'Computer Basics';
    } else if (lowerCat.includes('history') || lowerCat.includes('geography')) {
      categoryId = 'civil-services';
      examId = 'state-psc-defence';
      examName = 'State PSC & UPSC Static GK Live Batch';
      subject = lowerCat.includes('history') ? 'History' : 'Geography';
    }

    const diffRaw = item.difficulty.toLowerCase();
    const difficulty =
      diffRaw === 'easy' ? 'Foundation' : diffRaw === 'hard' ? 'Advanced' : 'Standard';

    result.push({
      id: `opentdb-${batchTag}-${i + 1}`,
      categoryId,
      examId,
      examName,
      branch: 'Open Static GK & Science',
      subject,
      topic: decodeHtmlEntities(item.category),
      difficulty,
      question: decodeHtmlEntities(item.question),
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctIndex,
      explanation: `Verified open-license answer: "${correct}" (${decodeHtmlEntities(
        item.category
      )}).`,
      sourceAttribution: 'Open Trivia Database (opentdb.com)',
      license: 'CC-BY-SA 4.0',
    });
  }

  return result;
}
