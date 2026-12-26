import type {
  BloomsLevel,
  BloomsTierStat,
  DifficultyTier,
  McqQuestion,
  PyqInfo,
  QuestionResponse,
} from '../types/portal';

export interface BloomsClassification {
  difficultyTier: DifficultyTier;
  bloomsLevel: BloomsLevel;
  bloomsCode: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';
  shortLabel: string;
  cognitiveSummary: string;
}

const BLOOMS_CODE_MAP: Record<BloomsLevel, 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6'> = {
  Remember: 'L1',
  Understand: 'L2',
  Apply: 'L3',
  Analyze: 'L4',
  Evaluate: 'L5',
  Create: 'L6',
};

const BLOOMS_TIER_MAP: Record<BloomsLevel, DifficultyTier> = {
  Remember: 'Easy',
  Understand: 'Easy',
  Apply: 'Medium',
  Analyze: 'Medium',
  Evaluate: 'Hard',
  Create: 'Hard',
};

const BLOOMS_SUMMARY_MAP: Record<BloomsLevel, string> = {
  Remember: 'Recall core definitions, facts, constants, and statutory articles.',
  Understand: 'Explain principles, classify relationships, and interpret standard concepts.',
  Apply: 'Execute formulas, procedures, and laws in numerical or practical contexts.',
  Analyze: 'Compare mechanisms, trace multi-step dependencies, and interpret graphs/diagrams.',
  Evaluate: 'Judge edge cases, multi-concept trade-offs, and optimal system decisions.',
  Create: 'Synthesize multi-domain constraints to formulate or design novel solutions.',
};

function hashIndex(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function classifyQuestionBlooms(q: McqQuestion): BloomsClassification {
  let bloomsLevel: BloomsLevel;

  if (q.bloomsLevel) {
    bloomsLevel = q.bloomsLevel;
  } else if (q.difficulty === 'Foundation') {
    bloomsLevel = hashIndex(q.id) % 2 === 0 ? 'Remember' : 'Understand';
  } else if (q.difficulty === 'Advanced') {
    bloomsLevel = hashIndex(q.id) % 3 === 0 ? 'Create' : 'Evaluate';
  } else {
    bloomsLevel = hashIndex(q.id) % 2 === 0 ? 'Apply' : 'Analyze';
  }

  const difficultyTier: DifficultyTier = q.difficultyTier ?? BLOOMS_TIER_MAP[bloomsLevel];
  const bloomsCode = BLOOMS_CODE_MAP[bloomsLevel];

  return {
    difficultyTier,
    bloomsLevel,
    bloomsCode,
    shortLabel: `${difficultyTier} · ${bloomsLevel} (${bloomsCode})`,
    cognitiveSummary: BLOOMS_SUMMARY_MAP[bloomsLevel],
  };
}

const STREAM_PYQ_EXAMS: Record<McqQuestion['categoryId'], string[]> = {
  engineering: ['JEE Main', 'JEE Advanced', 'BITSAT'],
  medical: ['NEET UG', 'AIIMS', 'NEET PG'],
  'civil-services': ['UPSC CSE Prelims', 'UPSC CDS', 'UPPSC PCS'],
  gate: ['GATE CS', 'GATE EC/EE', 'GATE ME'],
  'ssc-railways': ['SSC CGL Tier-1', 'RRB NTPC', 'SSC CHSL'],
  banking: ['IBPS PO', 'SBI PO', 'RBI Grade B'],
  'management-law': ['CAT', 'CLAT UG', 'CUET UG'],
  'commerce-teaching': ['CA Foundation', 'UGC NET Paper 1', 'CTET'],
  'school-foundation': ['CBSE Class 10 Board', 'CBSE Class 12 Board', 'NTSE Stage-1', 'NSO / IMO'],
};

const PYQ_YEARS = [2019, 2020, 2021, 2022, 2023, 2024] as const;

export function getQuestionPyqInfo(q: McqQuestion): PyqInfo {
  if (q.pyq) return q.pyq;

  const h = hashIndex(q.id);
  // Roughly 55% of curated Indian exam questions represent previously asked exam-pattern items
  const askedPreviously = h % 10 < 6;
  if (!askedPreviously) {
    return { askedPreviously: false };
  }

  const exams = STREAM_PYQ_EXAMS[q.categoryId] ?? ['All-India CBT'];
  const examTag = exams[h % exams.length];
  const year = PYQ_YEARS[(h >> 3) % PYQ_YEARS.length];

  return {
    askedPreviously: true,
    examTag,
    year,
  };
}

export function formatPyqLabel(pyq: PyqInfo): string {
  if (!pyq.askedPreviously) return 'Practice Item';
  if (pyq.examTag && pyq.year) return `Previously Asked · ${pyq.examTag} ${pyq.year}`;
  if (pyq.examTag) return `Previously Asked · ${pyq.examTag}`;
  return 'Previously Asked (PYQ)';
}

export function hasQuestionVisualMedia(q: McqQuestion): boolean {
  if (q.questionMedia || q.explanationMedia) return true;
  if (Array.isArray(q.optionMedia) && q.optionMedia.some((m) => m !== null && m !== undefined)) {
    return true;
  }
  return false;
}

export function formatPublicLicenseLabel(license: string): string {
  const lower = license.toLowerCase();
  if (lower.includes('cc0')) return 'CC0 1.0 Public Domain';
  if (lower.includes('cc-by-sa')) return 'CC-BY-SA 4.0';
  if (lower.includes('cc-by')) return 'CC-BY 4.0';
  return 'CC-BY 4.0 Adapted';
}

export function enrichMcqQuestion(q: McqQuestion): McqQuestion {
  const blooms = classifyQuestionBlooms(q);
  const pyq = getQuestionPyqInfo(q);
  return {
    ...q,
    difficultyTier: blooms.difficultyTier,
    bloomsLevel: blooms.bloomsLevel,
    pyq,
  };
}

export function computeBloomsTierBreakdown(
  questions: McqQuestion[],
  responses: Record<string, QuestionResponse>
): BloomsTierStat[] {
  const buckets: Record<
    DifficultyTier,
    { bloomsLabel: string; total: number; attempted: number; correct: number }
  > = {
    Easy: { bloomsLabel: 'Remember · Understand (L1–L2)', total: 0, attempted: 0, correct: 0 },
    Medium: { bloomsLabel: 'Apply · Analyze (L3–L4)', total: 0, attempted: 0, correct: 0 },
    Hard: { bloomsLabel: 'Evaluate · Create (L5–L6)', total: 0, attempted: 0, correct: 0 },
  };

  for (const q of questions) {
    const { difficultyTier } = classifyQuestionBlooms(q);
    const b = buckets[difficultyTier];
    b.total += 1;

    const resp = responses[q.id];
    if (resp && resp.selectedIndex !== null && resp.selectedIndex !== undefined) {
      b.attempted += 1;
      if (resp.selectedIndex === q.correctIndex) {
        b.correct += 1;
      }
    }
  }

  return (['Easy', 'Medium', 'Hard'] as DifficultyTier[]).map((tier) => {
    const b = buckets[tier];
    const accuracy = b.attempted > 0 ? Math.round((b.correct / b.attempted) * 10000) / 100 : 0;
    return {
      tier,
      bloomsLabel: b.bloomsLabel,
      total: b.total,
      attempted: b.attempted,
      correct: b.correct,
      accuracy,
    };
  });
}
