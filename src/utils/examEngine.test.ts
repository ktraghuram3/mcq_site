import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePaletteSummary,
  evaluateTestAttempt,
  filterOpenSources,
  formatTimer,
  parseImportedMcqJson,
  serializeOpenSourcesToCsv,
} from './examEngine';
import type { McqQuestion, OpenMcqSource } from '../types/portal';

const sampleQuestions: McqQuestion[] = [
  {
    id: 'q1',
    categoryId: 'engineering',
    examId: 'jee-main',
    examName: 'JEE Main',
    branch: 'Engineering (PCM)',
    subject: 'Physics',
    topic: 'Kinematics',
    difficulty: 'Standard',
    question: 'What is the SI unit of impulse?',
    options: ['N·s', 'N/m', 'J/s', 'kg·m/s²'],
    correctIndex: 0,
    explanation: 'Impulse equals change in momentum, with SI unit N·s.',
    sourceAttribution: 'ClassTurn Open STEM Bank',
    license: 'CC-BY 4.0',
  },
  {
    id: 'q2',
    categoryId: 'engineering',
    examId: 'jee-main',
    examName: 'JEE Main',
    branch: 'Engineering (PCM)',
    subject: 'Chemistry',
    topic: 'Atomic Structure',
    difficulty: 'Foundation',
    question: 'Which orbital has n=3 and l=2?',
    options: ['3s', '3p', '3d', '2d'],
    correctIndex: 2,
    explanation: 'l=2 corresponds to the d-subshell, so n=3, l=2 is 3d.',
    sourceAttribution: 'ClassTurn Open STEM Bank',
    license: 'CC-BY 4.0',
  },
  {
    id: 'q3',
    categoryId: 'engineering',
    examId: 'jee-main',
    examName: 'JEE Main',
    branch: 'Engineering (PCM)',
    subject: 'Physics',
    topic: 'Optics',
    difficulty: 'Standard',
    question: 'Refractive index of vacuum is:',
    options: ['0', '1', '1.33', '1.5'],
    correctIndex: 1,
    explanation: 'Speed of light in vacuum equals c, so n = c/c = 1.',
    sourceAttribution: 'ClassTurn Open STEM Bank',
    license: 'CC-BY 4.0',
  },
];

test('evaluateTestAttempt calculates JEE +4 / -1 negative marking accurately', () => {
  const result = evaluateTestAttempt({
    attemptId: 'att-1',
    examId: 'jee-main',
    examName: 'JEE Main',
    categoryId: 'engineering',
    categoryName: 'Engineering Entrance',
    branch: 'PCM',
    mode: 'exam',
    durationSeconds: 185,
    markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
    questions: sampleQuestions,
    responses: {
      q1: { selectedIndex: 0, markedForReview: false, visited: true }, // +4
      q2: { selectedIndex: 1, markedForReview: false, visited: true }, // -1
      q3: { selectedIndex: null, markedForReview: true, visited: true }, // 0
    },
  });

  assert.equal(result.totalQuestions, 3);
  assert.equal(result.attempted, 2);
  assert.equal(result.correct, 1);
  assert.equal(result.wrong, 1);
  assert.equal(result.unattempted, 1);
  assert.equal(result.score, 3);
  assert.equal(result.maxScore, 12);
  assert.equal(result.percentage, 25);
  assert.equal(result.accuracy, 50);
  assert.equal(result.subjectBreakdown.length, 2);
  const physics = result.subjectBreakdown.find((s) => s.subject === 'Physics');
  assert.ok(physics);
  assert.equal(physics.marksEarned, 4);
  assert.equal(physics.accuracy, 100);
});

test('evaluateTestAttempt handles UPSC +2 / -0.66 decimal negative marking', () => {
  const result = evaluateTestAttempt({
    attemptId: 'att-upsc',
    examId: 'upsc-cse',
    examName: 'UPSC CSE Prelims',
    categoryId: 'civil-services',
    categoryName: 'Civil Services',
    branch: 'General Studies',
    mode: 'exam',
    durationSeconds: 120,
    markingScheme: { correctMarks: 2, wrongPenalty: 0.66, label: '+2 / -0.66' },
    questions: sampleQuestions.slice(0, 2),
    responses: {
      q1: { selectedIndex: 0, markedForReview: false, visited: true },
      q2: { selectedIndex: 0, markedForReview: false, visited: true },
    },
  });

  assert.equal(result.score, 1.34);
  assert.equal(result.maxScore, 4);
});

test('computePaletteSummary tallies all five CBT question states', () => {
  const summary = computePaletteSummary(sampleQuestions, {
    q1: { selectedIndex: 0, markedForReview: true, visited: true },
    q2: { selectedIndex: null, markedForReview: false, visited: true },
  });

  assert.equal(summary.answeredAndMarked, 1);
  assert.equal(summary.notAnswered, 1);
  assert.equal(summary.notVisited, 1);
  assert.equal(summary.answered, 0);
  assert.equal(summary.markedOnly, 0);
});

test('formatTimer renders MM:SS and HH:MM:SS cleanly', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(3661), '01:01:01');
  assert.equal(formatTimer(-10), '00:00');
});

test('filterOpenSources filters by category, commercial safety, and search query', () => {
  const sources: OpenMcqSource[] = [
    {
      id: 'mmlu',
      name: 'MMLU-Pro',
      provider: 'TIGER-Lab',
      url: 'https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro',
      license: 'MIT',
      commercialStatus: 'commercial-free',
      commercialNote: 'Commercial OK',
      questionCount: '12,000+',
      formats: ['Parquet', 'JSON'],
      categories: ['engineering', 'gate'],
      branchesAndExams: ['GATE CS', 'JEE'],
      hasExplanations: true,
      summary: 'Multi-discipline college MCQs.',
      integrationTip: 'Use HuggingFace datasets.',
    },
    {
      id: 'sciq',
      name: 'SciQ',
      provider: 'AllenAI',
      url: 'https://allenai.org/data/sciq',
      license: 'CC-BY-NC 3.0',
      commercialStatus: 'verify-terms',
      commercialNote: 'Non-commercial license.',
      questionCount: '13,679',
      formats: ['JSON'],
      categories: ['medical'],
      branchesAndExams: ['NEET'],
      hasExplanations: true,
      summary: 'Science crowdsourced MCQs.',
      integrationTip: 'Non-commercial only.',
    },
  ];

  assert.equal(
    filterOpenSources(sources, { query: '', categoryId: 'all', commercialFilter: 'commercial-safe' })
      .length,
    1
  );
  assert.equal(
    filterOpenSources(sources, { query: 'gate', categoryId: 'gate', commercialFilter: 'all' })[0]
      ?.id,
    'mmlu'
  );
});

test('serializeOpenSourcesToCsv properly escapes commas and quotes', () => {
  const csv = serializeOpenSourcesToCsv([
    {
      id: 'a1',
      name: 'AQuA-RAT "Algebra"',
      provider: 'DeepMind',
      url: 'https://github.com/google-deepmind/AQuA',
      license: 'Apache-2.0',
      commercialStatus: 'commercial-free',
      commercialNote: 'Free, commercial OK',
      questionCount: '100,000+',
      formats: ['JSONL'],
      categories: ['ssc-railways'],
      branchesAndExams: ['SSC CGL', 'CAT'],
      hasExplanations: true,
      summary: 'Quant bank',
      integrationTip: 'Convert JSONL',
    },
  ]);

  assert.ok(csv.includes('"AQuA-RAT ""Algebra"""'));
  assert.ok(csv.includes('"Free, commercial OK"'));
  assert.ok(csv.includes('"100,000+"'));
});

test('parseImportedMcqJson validates empty, invalid, and valid JSON MCQ arrays', () => {
  assert.equal(parseImportedMcqJson('').ok, false);
  assert.equal(parseImportedMcqJson('{bad json').ok, false);
  assert.equal(parseImportedMcqJson('[{"question":"Q1","options":["A","B"],"correctIndex":0}]').ok, false);

  const valid = parseImportedMcqJson(
    JSON.stringify([
      {
        question: 'Which Article of the Indian Constitution abolishes untouchability?',
        options: ['Article 15', 'Article 17', 'Article 19', 'Article 21'],
        correctIndex: 1,
        categoryId: 'civil-services',
        examId: 'upsc-prelims-gs',
        examName: 'UPSC CSE Prelims',
        subject: 'Indian Polity',
        license: 'CC0 1.0',
      },
    ])
  );

  assert.equal(valid.ok, true);
  assert.equal(valid.questions.length, 1);
  assert.equal(valid.questions[0].correctIndex, 1);
  assert.equal(valid.questions[0].license, 'CC0 1.0');
});

import { computeStudentPerformanceProfile } from './examEngine';
import {
  buildAllUniformExamBatches,
  convertOpenTdbToUniformQuestions,
  createLiveUniformBatchPayload,
  parseUniformBatchFile,
  serializeUniformBatchToCsv,
} from './uniformBatch';
import { EXAM_CATEGORIES, EXAM_TRACKS, BUILTIN_QUESTIONS } from '../data/examsAndQuestions';
import { EXTRA_BATCH_QUESTIONS } from '../data/uniformMcqBatchesExtra';
import { WAVE2_ALL_QUESTIONS, WAVE2_UNIFORM_BATCH_DEFS } from '../data/uniformMcqBatchesWave2';

import { BRANCH_EXPANSION_QUESTIONS } from '../data/branchExpansionMcqs';
import {
  buildHuggingFaceRowsUrl,
  createBulkImportedBatchPayload,
  getCategoryDriveFolderName,
  LIVE_OPEN_DATASET_STREAMS,
  normalizeHuggingFaceRowsToMcqs,
} from './openDatasetImporter';

test('all 13 Indian exam batches across 9 categories contain commercially cleared uniform MCQs with zero duplicates', () => {
  const coreCombined = [
    ...VISUAL_RICH_QUESTIONS,
    ...BRANCH_EXPANSION_QUESTIONS,
    ...BUILTIN_QUESTIONS,
    ...EXTRA_BATCH_QUESTIONS,
  ];
  const batches = buildAllUniformExamBatches(
    EXAM_CATEGORIES,
    EXAM_TRACKS,
    coreCombined,
    WAVE2_UNIFORM_BATCH_DEFS
  );

  assert.equal(batches.length, 13);
  const seenIds = new Set<string>();
  const seenBatchNums = new Set<number>();
  let totalCount = 0;

  for (const batch of batches) {
    assert.equal(batch.schemaVersion, 'classturn-mcq-v1');
    assert.ok(!seenBatchNums.has(batch.batchNumber), `Duplicate batch number: ${batch.batchNumber}`);
    seenBatchNums.add(batch.batchNumber);
    assert.ok(batch.questionCount >= 12, `${batch.title} should have at least 12 uniform MCQs`);
    assert.ok(batch.fileName.endsWith('.json'));
    for (const q of batch.questions) {
      assert.ok(!seenIds.has(q.id), `Duplicate MCQ ID found: ${q.id}`);
      seenIds.add(q.id);
      assert.equal(q.commercialCleared, true, `${q.id} should be commercially cleared`);
      assert.ok(q.options.A && q.options.B && q.options.C && q.options.D);
    }
    totalCount += batch.questionCount;
  }

  assert.equal(totalCount, 237);
  assert.equal(WAVE2_ALL_QUESTIONS.length, 60);

  // Round-trip JSON + CSV serialization check for Wave 1 and Wave 2 batches
  for (const target of [batches[0], batches[8], batches[12]]) {
    const jsonText = JSON.stringify(target);
    const parsed = parseUniformBatchFile(jsonText);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.questions.length, target.questionCount);

    const csv = serializeUniformBatchToCsv(target);
    assert.ok(csv.includes('Batch_ID,Question_ID,Exam_Category'));
    assert.ok(csv.includes(target.batchId));
  }
});

test('convertOpenTdbToUniformQuestions and createLiveUniformBatchPayload produce valid Batch 13+', () => {
  const converted = convertOpenTdbToUniformQuestions(
    [
      {
        category: 'Science &amp; Nature',
        difficulty: 'easy',
        question: 'What is Newton&apos;s second law?',
        correct_answer: 'F = m &times; a',
        incorrect_answers: ['E = mc2', 'V = IR', 'PV = nRT'],
      },
    ],
    'test'
  );
  assert.equal(converted.length, 1);
  assert.equal(converted[0].license, 'CC-BY-SA 4.0');
  assert.equal(converted[0].question, "What is Newton's second law?");
  assert.equal(converted[0].options[converted[0].correctIndex], 'F = m × a');
  assert.equal(converted[0].options.length, 4);

  const liveBatch = createLiveUniformBatchPayload({
    batchNumber: 13,
    subjectLabel: 'Science & Nature',
    subjectSlug: 'science-nature',
    categoryId: 'ssc-railways',
    targetExams: ['RRB NTPC', 'SSC CGL'],
    questions: converted,
  });
  assert.equal(liveBatch.batchId, 'batch-13-live-science-nature');
  assert.equal(liveBatch.fileName, 'Batch_13_live_science-nature_uniform_mcqs.json');
  assert.equal(liveBatch.questionCount, 1);
  assert.equal(liveBatch.questions[0].commercialCleared, true);
});

test('computeStudentPerformanceProfile tracks stream mastery, weak subjects, and missed questions', () => {
  const attempt = evaluateTestAttempt({
    attemptId: 'att-perf-1',
    examId: 'jee-main',
    examName: 'JEE Main',
    categoryId: 'engineering',
    categoryName: 'Engineering Entrance (JEE)',
    branch: 'PCM',
    mode: 'exam',
    durationSeconds: 60,
    markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
    questions: sampleQuestions,
    responses: {
      q1: { selectedIndex: 0, markedForReview: false, visited: true }, // Physics right
      q2: { selectedIndex: 0, markedForReview: false, visited: true }, // Chemistry wrong
      q3: { selectedIndex: 1, markedForReview: false, visited: true }, // Physics right
    },
  });

  const profile = computeStudentPerformanceProfile([attempt], sampleQuestions);
  assert.equal(profile.totalTests, 1);
  assert.equal(profile.totalAttemptedQuestions, 3);
  assert.equal(profile.totalCorrect, 2);
  assert.equal(profile.avgSecondsPerQuestion, 20);
  assert.deepEqual(profile.missedQuestionIds, ['q2']);
  assert.equal(profile.streamMastery[0].status, 'Developing');
  assert.equal(profile.subjectStats[0].subject, 'Chemistry');
  assert.equal(profile.subjectStats[0].accuracy, 0);
  assert.ok(Array.isArray(profile.bloomsStats));
  assert.equal(profile.bloomsStats?.length, 3);
});

import {
  classifyQuestionBlooms,
  computeBloomsTierBreakdown,
  formatPublicLicenseLabel,
  formatPyqLabel,
  hasQuestionVisualMedia,
} from './bloomsTaxonomy';
import { VISUAL_RICH_QUESTIONS } from '../data/visualRichMcqs';
import {
  buildErpAttemptPayload,
  buildErpDeepLinkUrl,
  DEFAULT_ERP_STUDENT,
  getMentorAlertLevel,
  parseErpContextFromUrl,
  serializeErpGradebookCsv,
} from './erpBridge';

test('visualRichMcqs cover question images, option-level visuals, explanation diagrams, Bloom tiers, and PYQ tags', () => {
  assert.equal(VISUAL_RICH_QUESTIONS.length, 12);

  const withQuestionMedia = VISUAL_RICH_QUESTIONS.filter((q) => Boolean(q.questionMedia));
  const withOptionMedia = VISUAL_RICH_QUESTIONS.filter((q) =>
    Boolean(q.optionMedia?.some((m) => m !== null))
  );
  const withExplanationMedia = VISUAL_RICH_QUESTIONS.filter((q) => Boolean(q.explanationMedia));

  assert.ok(withQuestionMedia.length >= 6, 'Should include multiple question-level visuals');
  assert.ok(withOptionMedia.length >= 4, 'Should include multiple option-level A-D visuals');
  assert.ok(withExplanationMedia.length >= 3, 'Should include answer explanation visuals');

  for (const q of VISUAL_RICH_QUESTIONS) {
    assert.equal(hasQuestionVisualMedia(q), true);
    const blooms = classifyQuestionBlooms(q);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(blooms.difficultyTier));
    assert.ok(formatPublicLicenseLabel(q.license).includes('CC'));
  }

  assert.equal(
    formatPyqLabel({ askedPreviously: true, examTag: 'JEE Main', year: 2023 }),
    'Previously Asked · JEE Main 2023'
  );
  assert.equal(formatPyqLabel({ askedPreviously: false }), 'Practice Item');

  const bloomsStats = computeBloomsTierBreakdown(VISUAL_RICH_QUESTIONS.slice(0, 3), {
    [VISUAL_RICH_QUESTIONS[0].id]: { selectedIndex: VISUAL_RICH_QUESTIONS[0].correctIndex, markedForReview: false, visited: true },
    [VISUAL_RICH_QUESTIONS[1].id]: { selectedIndex: 3, markedForReview: false, visited: true },
    [VISUAL_RICH_QUESTIONS[2].id]: { selectedIndex: VISUAL_RICH_QUESTIONS[2].correctIndex, markedForReview: false, visited: true },
  });
  assert.equal(bloomsStats.find((b) => b.tier === 'Easy')?.accuracy, 100);
  assert.equal(bloomsStats.find((b) => b.tier === 'Medium')?.accuracy, 50);
});

test('ClassTurn ERP bridge parses URL params, builds deep-links, sync payloads, and CSV gradebooks', () => {
  const parsed = parseErpContextFromUrl(
    '?erp_student_id=CT-999&erp_name=Priya+Verma&erp_roll=26NEET999&erp_batch=NEET-2026-A&erp_org=CT-BLR&erp_webhook=https://erp.classturn.com/hooks/mcq'
  );
  assert.equal(parsed.linkedFromErpParams, true);
  assert.equal(parsed.student.studentId, 'CT-999');
  assert.equal(parsed.student.studentName, 'Priya Verma');
  assert.equal(parsed.student.rollNumber, '26NEET999');
  assert.equal(parsed.config.webhookUrl, 'https://erp.classturn.com/hooks/mcq');

  const deepLink = buildErpDeepLinkUrl(
    'https://mcq.classturn.com',
    parsed.student,
    parsed.config.webhookUrl
  );
  assert.ok(deepLink.includes('erp_student_id=CT-999'));
  assert.ok(deepLink.includes('erp_batch=NEET-2026-A'));

  const attempt = evaluateTestAttempt({
    attemptId: 'att-erp-1',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    categoryId: 'engineering',
    categoryName: 'Engineering',
    branch: 'PCM',
    mode: 'exam',
    durationSeconds: 95,
    markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
    questions: sampleQuestions,
    responses: {
      q1: { selectedIndex: 0, markedForReview: false, visited: true },
      q2: { selectedIndex: 2, markedForReview: false, visited: true },
      q3: { selectedIndex: 1, markedForReview: false, visited: true },
    },
  });

  const payload = buildErpAttemptPayload(attempt, DEFAULT_ERP_STUDENT);
  assert.equal(payload.schemaVersion, 'classturn-erp-attempt-v1');
  assert.equal(payload.mentorAlertLevel, 'On Track');
  assert.equal(getMentorAlertLevel(40, 30), 'Mentor Intervention Needed');

  const csv = serializeErpGradebookCsv(DEFAULT_ERP_STUDENT, [attempt]);
  assert.ok(csv.includes('Institution_Code,Student_ID,Roll_Number'));
  assert.ok(csv.includes(DEFAULT_ERP_STUDENT.rollNumber));
});

test('all 9 Indian exam categories have Easy, Medium, Hard (Bloom L1-L6), PYQ, Visual diagrams, and dedicated branch tracks', () => {
  assert.equal(EXAM_CATEGORIES.length, 9);
  assert.equal(EXAM_TRACKS.length, 24);

  const allBank = [
    ...VISUAL_RICH_QUESTIONS,
    ...BRANCH_EXPANSION_QUESTIONS,
    ...BUILTIN_QUESTIONS,
    ...EXTRA_BATCH_QUESTIONS,
    ...WAVE2_ALL_QUESTIONS,
  ];

  for (const cat of EXAM_CATEGORIES) {
    const catQs = allBank.filter((q) => q.categoryId === cat.id);
    const easy = catQs.filter((q) => classifyQuestionBlooms(q).difficultyTier === 'Easy').length;
    const med = catQs.filter((q) => classifyQuestionBlooms(q).difficultyTier === 'Medium').length;
    const hard = catQs.filter((q) => classifyQuestionBlooms(q).difficultyTier === 'Hard').length;
    const visual = catQs.filter((q) => hasQuestionVisualMedia(q)).length;

    assert.ok(easy >= 1, `${cat.name} must have Easy (L1-L2) MCQs`);
    assert.ok(med >= 1, `${cat.name} must have Medium (L3-L4) MCQs`);
    assert.ok(hard >= 1, `${cat.name} must have Hard (L5-L6) MCQs`);
    assert.ok(visual >= 1, `${cat.name} must have at least 1 Visual/Diagram MCQ`);
    assert.ok(getCategoryDriveFolderName(cat.id).startsWith('0'), `Folder name missing for ${cat.id}`);
  }

  for (const trackId of ['gate-ec', 'gate-ee', 'gate-me', 'gate-ce', 'upsc-nda-cds', 'cuet-ug-pg', 'ncert-class-9-10', 'ncert-class-11-12']) {
    const trackQs = allBank.filter((q) => q.examId === trackId);
    assert.ok(trackQs.length >= 3, `Dedicated branch track ${trackId} should have >= 3 MCQs`);
  }
});

test('openDatasetImporter normalizes MedMCQA, MMLU, SciQ, and ARC rows into uniform classturn-mcq-v1 batches', () => {
  assert.equal(LIVE_OPEN_DATASET_STREAMS.length, 12);

  const medStream = LIVE_OPEN_DATASET_STREAMS.find((s) => s.format === 'medmcqa')!;
  const mmluStream = LIVE_OPEN_DATASET_STREAMS.find((s) => s.format === 'mmlu')!;
  const sciqStream = LIVE_OPEN_DATASET_STREAMS.find((s) => s.format === 'sciq')!;
  const arcStream = LIVE_OPEN_DATASET_STREAMS.find((s) => s.format === 'arc')!;

  assert.ok(buildHuggingFaceRowsUrl(medStream, 50, 25).includes('offset=50&length=25'));

  const medOut = normalizeHuggingFaceRowsToMcqs(
    [
      {
        row_idx: 0,
        row: {
          question: 'Which cranial nerve supplies the lateral rectus muscle?',
          opa: 'Oculomotor',
          opb: 'Trochlear',
          opc: 'Abducens',
          opd: 'Facial',
          cop: 2,
          exp: 'LR6 (Abducens CN VI) supplies lateral rectus.',
          subject_name: 'Anatomy',
          topic_name: 'Cranial Nerves',
        },
      },
    ],
    medStream,
    't1'
  );
  assert.equal(medOut.length, 1);
  assert.equal(medOut[0].correctIndex, 2);
  assert.equal(medOut[0].license, 'MIT License');

  const mmluOut = normalizeHuggingFaceRowsToMcqs(
    [
      {
        row_idx: 1,
        row: {
          question: 'Evaluate which time complexity best describes binary search on a sorted array.',
          subject: 'college_computer_science',
          choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
          answer: 1,
        },
      },
    ],
    mmluStream,
    't2'
  );
  assert.equal(mmluOut.length, 1);
  assert.equal(mmluOut[0].correctIndex, 1);
  assert.equal(mmluOut[0].difficultyTier, 'Hard');

  const sciqOut = normalizeHuggingFaceRowsToMcqs(
    [
      {
        row_idx: 2,
        row: {
          question: 'What organelle is the powerhouse of eukaryotic cells?',
          correct_answer: 'Mitochondria',
          distractor1: 'Ribosome',
          distractor2: 'Golgi body',
          distractor3: 'Lysosome',
          support: 'Mitochondria generate ATP via oxidative phosphorylation.',
        },
      },
    ],
    sciqStream,
    't3'
  );
  assert.equal(sciqOut.length, 1);
  assert.equal(sciqOut[0].options[sciqOut[0].correctIndex], 'Mitochondria');
  assert.equal(sciqOut[0].license, 'CC-BY 4.0');

  const arcOut = normalizeHuggingFaceRowsToMcqs(
    [
      {
        row_idx: 3,
        row: {
          question: 'Which experiment best tests whether soil pH affects bean germination?',
          choices: { label: ['A', 'B', 'C', 'D'], text: ['Vary light', 'Vary pH only', 'Vary water', 'No control'] },
          answerKey: 'B',
        },
      },
    ],
    arcStream,
    't4'
  );
  assert.equal(arcOut.length, 1);
  assert.equal(arcOut[0].correctIndex, 1);
  assert.equal(arcOut[0].difficultyTier, 'Hard');

  const bulkBatch = createBulkImportedBatchPayload({
    batchNumber: 14,
    stream: medStream,
    offset: 0,
    questions: medOut,
  });
  assert.equal(bulkBatch.schemaVersion, 'classturn-mcq-v1');
  assert.equal(bulkBatch.questionCount, 1);
  assert.equal(bulkBatch.questions[0].commercialCleared, true);
});

import { evaluateScientificExpression } from './scientificCalc';
import {
  classifyQuestionTimeBehavior,
  getQuestionFormat,
  isResponseCorrect,
} from './examEngine';
import { ADVANCED_FORMAT_QUESTIONS } from '../data/advancedFormatMcqs';

test('scientificCalc evaluates GATE expressions safely without eval()', () => {
  const frac = evaluateScientificExpression('(2/3)*600', 'DEG');
  assert.equal(frac.ok, true);
  if (frac.ok) assert.equal(frac.value, 400);

  const sin30 = evaluateScientificExpression('sin(30)', 'DEG');
  assert.equal(sin30.ok, true);
  if (sin30.ok) assert.ok(Math.abs(sin30.value - 0.5) < 1e-6);

  const log100 = evaluateScientificExpression('log(100)', 'DEG');
  assert.equal(log100.ok, true);
  if (log100.ok) assert.equal(log100.value, 2);

  const sqrt144 = evaluateScientificExpression('sqrt(144) + 2^3', 'DEG');
  assert.equal(sqrt144.ok, true);
  if (sqrt144.ok) assert.equal(sqrt144.value, 20);

  const divZero = evaluateScientificExpression('10 / (5 - 5)', 'DEG');
  assert.equal(divZero.ok, false);
});

test('multi-format scoring handles NAT tolerance, MSQ exact match, zero penalty on NAT/MSQ, time behavior, and tabSwitchCount', () => {
  const natQ = ADVANCED_FORMAT_QUESTIONS.find((q) => q.format === 'nat')!;
  const msqQ = ADVANCED_FORMAT_QUESTIONS.find((q) => q.format === 'msq')!;
  const passageQ = ADVANCED_FORMAT_QUESTIONS.find((q) => q.format === 'passage')!;
  const arQ = ADVANCED_FORMAT_QUESTIONS.find((q) => q.format === 'assertion-reason')!;
  const matchQ = ADVANCED_FORMAT_QUESTIONS.find((q) => q.format === 'match')!;

  assert.ok(natQ && msqQ && passageQ && arQ && matchQ);
  assert.ok(ADVANCED_FORMAT_QUESTIONS.length >= 14);
  assert.ok(ADVANCED_FORMAT_QUESTIONS.every((q) => Boolean(q.bilingualHi?.question)));

  assert.equal(
    isResponseCorrect(natQ, {
      selectedIndex: null,
      numericalValue: String(natQ.numericalAnswer!.value),
      markedForReview: false,
      visited: true,
    }),
    true
  );

  const result = evaluateTestAttempt({
    attemptId: 'att-mf-1',
    examId: 'multi-format-pro-cbt',
    examName: 'Multi-Format CBT',
    categoryId: 'gate',
    categoryName: 'GATE',
    branch: 'Multi-Format',
    mode: 'exam',
    durationSeconds: 140,
    markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
    questions: [natQ, msqQ, passageQ, arQ],
    tabSwitchCount: 2,
    responses: {
      [natQ.id]: {
        selectedIndex: null,
        numericalValue: String(natQ.numericalAnswer!.value),
        timeSpentSeconds: 30,
        markedForReview: false,
        visited: true,
      },
      [msqQ.id]: {
        selectedIndex: null,
        selectedIndices: [msqQ.correctIndices![0]],
        timeSpentSeconds: 90,
        markedForReview: false,
        visited: true,
      },
      [passageQ.id]: {
        selectedIndex: ((passageQ.correctIndex + 1) % 4) as 0 | 1 | 2 | 3,
        timeSpentSeconds: 6,
        markedForReview: false,
        visited: true,
      },
      [arQ.id]: {
        selectedIndex: arQ.correctIndex,
        timeSpentSeconds: 25,
        markedForReview: false,
        visited: true,
      },
    },
  });

  assert.equal(getQuestionFormat(natQ), 'nat');
  assert.equal(result.correct, 2);
  assert.equal(result.wrong, 2);
  assert.equal(result.score, 7);
  assert.equal(result.tabSwitchCount, 2);
  assert.equal(result.timeAnalytics?.optimalCount, 2);
  assert.equal(result.timeAnalytics?.rushedCount, 1);
  assert.equal(result.timeAnalytics?.overtimeCount, 1);
  assert.ok((result.timeAnalytics?.estimatedPercentile ?? 0) > 0);

  assert.equal(classifyQuestionTimeBehavior(5, false, true), 'Rushed Guess');
  assert.equal(classifyQuestionTimeBehavior(85, false, true), 'Overtime Trap');
  assert.equal(classifyQuestionTimeBehavior(28, true, true), 'Optimal');
  assert.equal(classifyQuestionTimeBehavior(0, false, false), 'Skipped');
});



