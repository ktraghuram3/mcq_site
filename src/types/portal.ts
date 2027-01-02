export type PortalTab = 'home' | 'catalog' | 'progress' | 'faculty' | 'test' | 'results';

export type CampusRole =
  | 'Student'
  | 'Faculty'
  | 'HOD'
  | 'Exam Cell'
  | 'Principal'
  | 'Super Admin';

export interface CampusUserAccount {
  id: string;
  fullName: string;
  email: string;
  role: CampusRole;
  code: string; // Roll No for students, Employee Code for staff
  department: string;
  semester?: number;
}

export interface AssignedMcqTest {
  id: string;
  title: string;
  trackId: string;
  bookSubjectId: string;
  bookTitle: string;
  chapterCode?: string; // undefined = full book
  mode: TestMode;
  questionCount: number;
  durationMinutes: number;
  targetDepartment: 'ALL' | 'CSE' | 'ECE' | 'MECH';
  assignedByName: string;
  assignedByEmail: string;
  assignedAt: string;
  dueDate?: string;
  note?: string;
}

export type ExamCategoryId =
  | 'engineering'
  | 'medical'
  | 'civil-services'
  | 'gate'
  | 'ssc-railways'
  | 'banking'
  | 'management-law'
  | 'commerce-teaching'
  | 'school-foundation';

export type Difficulty = 'Foundation' | 'Standard' | 'Advanced';

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard';

export type BloomsLevel =
  | 'Remember'
  | 'Understand'
  | 'Apply'
  | 'Analyze'
  | 'Evaluate'
  | 'Create';

export type QuestionFormat =
  | 'mcq'
  | 'msq'
  | 'nat'
  | 'assertion-reason'
  | 'passage'
  | 'match';

export type McqDiagramId =
  | 'vt-uniform-accel'
  | 'vt-constant-vel'
  | 'vt-retardation'
  | 'vt-at-rest'
  | 'gate-and'
  | 'gate-or'
  | 'gate-nand'
  | 'gate-xor'
  | 'mol-linear'
  | 'mol-trigonal-planar'
  | 'mol-tetrahedral'
  | 'mol-bent'
  | 'geom-inscribed-angle'
  | 'geom-tangent-radius'
  | 'geom-secant-chord'
  | 'geom-similar-triangles'
  | 'sol-fbd-components'
  | 'sol-ohm-bridge'
  | 'sol-bst-traversal'
  | 'sol-supply-demand-shift'
  | 'sol-venn-syllogism'
  | 'sol-cardiac-cycle'
  | 'sol-breakeven-chart'
  | 'sol-rlc-resonance'
  | 'sol-beam-sfd-bmd'
  | 'sol-carnot-pv'
  | 'sol-concave-mirror'
  | 'sol-normal-distribution';

export type McqMedia =
  | {
      type: 'image';
      src: string;
      alt: string;
      caption?: string;
    }
  | {
      type: 'diagram';
      diagramId: McqDiagramId;
      alt: string;
      caption?: string;
    }
  | {
      type: 'inline-svg';
      svg: string;
      alt: string;
      caption?: string;
      diagramId?: string;
      labelMode?: string;
    };

export interface PyqInfo {
  askedPreviously: boolean;
  examTag?: string;
  year?: number;
}

export interface NumericalAnswerSpec {
  value: number;
  tolerance?: number;
  unit?: string;
}

export interface PassageBlock {
  title: string;
  body: string;
  tableHeaders?: string[];
  tableRows?: string[][];
}

export interface AssertionReasonBlock {
  assertion: string;
  reason: string;
}

export interface MatchColumnsBlock {
  leftTitle: string;
  rightTitle: string;
  leftItems: string[];
  rightItems: string[];
}

export interface BilingualHindiContent {
  question: string;
  options?: [string, string, string, string];
  passageBody?: string;
  explanation?: string;
}

export type TestMode = 'exam' | 'practice';

export type LanguageDisplayMode = 'en' | 'bilingual';

export interface MarkingScheme {
  correctMarks: number;
  wrongPenalty: number;
  label: string;
}

export interface ExamCategory {
  id: ExamCategoryId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  branches: string[];
  targetExams: string[];
  iconName:
    | 'Cpu'
    | 'Stethoscope'
    | 'Landmark'
    | 'CircuitBoard'
    | 'Train'
    | 'Building2'
    | 'Scale'
    | 'BookOpen'
    | 'GraduationCap';
}

export interface ExamTrack {
  id: string;
  categoryId: ExamCategoryId;
  name: string;
  branch: string;
  code: string;
  description: string;
  durationMinutes: number;
  markingScheme: MarkingScheme;
  subjects: string[];
  unitName?: string;
  unitSlug?: string;
  subjectId?: string;
  setNumber?: number;
  totalSetsInUnit?: number;
  questionCount?: number;
  setUrl?: string;
  questionIds?: string[];
}

export interface McqQuestion {
  id: string;
  categoryId: ExamCategoryId;
  examId: string;
  examName: string;
  branch: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  difficultyTier?: DifficultyTier;
  bloomsLevel?: BloomsLevel;
  pyq?: PyqInfo;
  format?: QuestionFormat;
  question: string;
  questionMedia?: McqMedia;
  passage?: PassageBlock;
  assertionReason?: AssertionReasonBlock;
  matchPairs?: MatchColumnsBlock;
  options: [string, string, string, string];
  optionMedia?: [McqMedia | null, McqMedia | null, McqMedia | null, McqMedia | null];
  correctIndex: 0 | 1 | 2 | 3;
  correctIndices?: number[];
  numericalAnswer?: NumericalAnswerSpec;
  explanation: string;
  optionExplanations?: [string, string, string, string];
  explanationMedia?: McqMedia;
  bilingualHi?: BilingualHindiContent;
  sourceAttribution: string;
  license: string;
  blindVerified?: boolean;
  bookTitle?: string;
  unitName?: string;
  chapterTitle?: string;
  chapterNo?: number;
  diagramId?: string;
  schemaVersion?: string;
  verifiedEvidenceQuote?: string;
  tags?: string[];
}

export interface UniformMcqRecord {
  id: string;
  categoryId: ExamCategoryId;
  examId: string;
  examName: string;
  branch: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  difficultyTier?: DifficultyTier;
  bloomsLevel?: BloomsLevel;
  pyq?: PyqInfo;
  format?: QuestionFormat;
  hasVisualMedia?: boolean;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctOption: 'A' | 'B' | 'C' | 'D';
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  sourceAttribution: string;
  license: string;
  commercialCleared: boolean;
}

export interface UniformMcqBatchPayload {
  schemaVersion: 'classturn-mcq-v1';
  batchNumber: number;
  batchId: string;
  fileName: string;
  title: string;
  categoryId: ExamCategoryId;
  categoryName: string;
  targetExams: string[];
  markingScheme: MarkingScheme;
  durationMinutes: number;
  questionCount: number;
  commercialNotice: string;
  generatedAt: string;
  questions: UniformMcqRecord[];
}

export interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export interface QuestionResponse {
  selectedIndex: number | null;
  selectedIndices?: number[];
  numericalValue?: string;
  timeSpentSeconds?: number;
  markedForReview: boolean;
  visited: boolean;
}

export type TimeBehaviorTag = 'Optimal' | 'Rushed Guess' | 'Overtime Trap' | 'Skipped';

export interface TimeAnalyticsSummary {
  avgSecondsPerQuestion: number;
  optimalCount: number;
  rushedCount: number;
  overtimeCount: number;
}

export interface QuestionIssueReport {
  id: string;
  questionId: string;
  questionSnippet: string;
  examName: string;
  subject: string;
  reason:
    | 'Wrong Answer Key'
    | 'Typo or Formula Error'
    | 'Unclear Diagram / Media'
    | 'Hindi Translation Issue'
    | 'Out of Syllabus';
  details: string;
  reportedBy: string;
  reportedAt: string;
  status: 'Open' | 'Resolved';
}

export interface SubjectBreakdown {
  subject: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy: number;
  marksEarned: number;
  maxMarks: number;
}

export interface BloomsTierStat {
  tier: DifficultyTier;
  bloomsLabel: string;
  total: number;
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface TestAttemptResult {
  id: string;
  examId: string;
  examName: string;
  categoryId: ExamCategoryId;
  categoryName: string;
  branch: string;
  mode: TestMode;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unattempted: number;
  score: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  markingScheme: MarkingScheme;
  subjectBreakdown: SubjectBreakdown[];
  bloomsBreakdown?: BloomsTierStat[];
  timeAnalytics?: TimeAnalyticsSummary;
  tabSwitchCount?: number;
  questionIds: string[];
  responses: Record<string, QuestionResponse>;
  studentId?: string;
  studentName?: string;
  rollNumber?: string;
  department?: string;
  assignmentId?: string;
  batchCode?: string;
}

export interface StreamMasteryStat {
  categoryId: ExamCategoryId;
  categoryName: string;
  attemptsCount: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  avgPercentage: number;
  status: 'Strong' | 'Developing' | 'Needs Focus';
}

export interface SubjectPerformanceStat {
  subject: string;
  attempted: number;
  correct: number;
  wrong: number;
  accuracy: number;
}

export interface StudentPerformanceProfile {
  totalTests: number;
  totalAttemptedQuestions: number;
  totalCorrect: number;
  avgAccuracy: number;
  bestPercentage: number;
  avgSecondsPerQuestion: number;
  totalRushedGuesses?: number;
  totalOvertimeTraps?: number;
  totalOptimalAnswers?: number;
  streamMastery: StreamMasteryStat[];
  subjectStats: SubjectPerformanceStat[];
  bloomsStats?: BloomsTierStat[];
  missedQuestionIds: string[];
}

export type CommercialStatus =
  | 'commercial-free'
  | 'attribution-required'
  | 'share-alike'
  | 'verify-terms';

export interface OpenMcqSource {
  id: string;
  name: string;
  provider: string;
  url: string;
  license: string;
  commercialStatus: CommercialStatus;
  commercialNote: string;
  questionCount: string;
  formats: string[];
  categories: ExamCategoryId[];
  branchesAndExams: string[];
  hasExplanations: boolean;
  summary: string;
  integrationTip: string;
}

export type ErpRole = 'mentor' | 'faculty' | 'admin';

export interface ErpStudentContext {
  studentId: string;
  studentName: string;
  rollNumber: string;
  batchCode: string;
  department: string;
  mentorName: string;
  institutionCode: string;
}

export interface ErpIntegrationConfig {
  erpBaseUrl: string;
  webhookUrl: string;
  apiKey: string;
  autoSyncOnSubmit: boolean;
  postMessageEnabled: boolean;
}

export interface ErpSyncRecord {
  id: string;
  attemptId: string;
  examName: string;
  studentId: string;
  rollNumber: string;
  score: number;
  maxScore: number;
  accuracy: number;
  syncedAt: string;
  status: 'Synced' | 'Queued' | 'Dispatched (ERP Frame)';
  target: string;
  note?: string;
}
