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
  Remember: 'Recall core definitions, facts, constants, and principles.',
  Understand: 'Explain concepts, classify relationships, and interpret standard ideas.',
  Apply: 'Apply formulas, procedures, and rules in practical contexts.',
  Analyze: 'Compare mechanisms, trace multi-step dependencies, and interpret diagrams.',
  Evaluate: 'Judge edge cases, multi-concept trade-offs, and optimal decisions.',
  Create: 'Synthesize multi-domain constraints to formulate solutions.',
};

export function classifyQuestionBlooms(q: McqQuestion): BloomsClassification {
  let bloomsLevel: BloomsLevel;

  if (q.bloomsLevel) {
    bloomsLevel = q.bloomsLevel;
  } else if (q.difficultyTier === 'Easy' || q.difficulty === 'Foundation') {
    bloomsLevel = 'Understand';
  } else if (q.difficultyTier === 'Hard' || q.difficulty === 'Advanced') {
    bloomsLevel = 'Analyze';
  } else {
    bloomsLevel = 'Apply';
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

export function getQuestionPyqInfo(q: McqQuestion): PyqInfo {
  if (q.pyq && q.pyq.askedPreviously === true && q.pyq.examTag) {
    return q.pyq;
  }
  return { askedPreviously: false };
}

export function formatPyqLabel(pyq: PyqInfo): string {
  if (!pyq.askedPreviously) return '';
  if (pyq.examTag && pyq.year) return `${pyq.examTag} ${pyq.year}`;
  if (pyq.examTag) return pyq.examTag;
  return 'PYQ';
}

export function hasQuestionVisualMedia(q: McqQuestion): boolean {
  if (q.questionMedia || q.explanationMedia) return true;
  if (Array.isArray(q.optionMedia) && q.optionMedia.some((m) => m !== null && m !== undefined)) {
    return true;
  }
  return false;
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
