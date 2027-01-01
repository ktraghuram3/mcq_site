import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  CircuitBoard,
  ClipboardCheck,
  Cpu,
  Download,
  GraduationCap,
  Image as ImageIcon,
  Landmark,
  Layers,
  Scale,
  SlidersHorizontal,
  Stethoscope,
  Train,
} from 'lucide-react';
import type {
  ErpStudentContext,
  ExamCategory,
  ExamCategoryId,
  PortalTab,
  TestMode,
} from '../types/portal';
import type { BankBookSummary, ClassturnBankIndex } from '../utils/classturnBankLoader';

interface HomeViewProps {
  categories: ExamCategory[];
  totalQuestions: number;
  totalTracks: number;
  visualQuestionsCount: number;
  pyqQuestionsCount: number;
  advancedFormatCount: number;
  completedAttemptsCount: number;
  erpStudent: ErpStudentContext;
  preparedBankIndex: ClassturnBankIndex | null;
  onStartPreparedBook: (book: BankBookSummary, mode: TestMode) => void;
  onExportPreparedBook: (book: BankBookSummary) => void;
  onSelectCategory: (categoryId: ExamCategoryId) => void;
  onNavigate: (tab: PortalTab) => void;
  onStartVisualPyqPractice: () => void;
  onStartMultiFormatTest: () => void;
  onOpenQBankBuilder: () => void;
  onStartQuickMixedTest: () => void;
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

export function HomeView({
  categories,
  totalQuestions,
  totalTracks,
  visualQuestionsCount,
  pyqQuestionsCount,
  advancedFormatCount,
  completedAttemptsCount,
  erpStudent,
  preparedBankIndex,
  onStartPreparedBook,
  onExportPreparedBook,
  onSelectCategory,
  onNavigate,
  onStartVisualPyqPractice,
  onStartMultiFormatTest,
  onOpenQBankBuilder,
}: HomeViewProps) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Hero section modeled directly on classturn.com */}
      <section className="text-center max-w-3xl mx-auto mb-12">
        <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-3">
          ClassTurn Student Examination Portal
        </p>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] leading-[1.16] tracking-tight text-[#1C1E21] text-balance mb-4">
          All-India Competitive Exam MCQ Practice &amp; CBT Portal
        </h1>
        <p className="text-base text-[#5A6570] leading-relaxed max-w-2xl mx-auto">
          Prepare for UPSC, JEE, NEET, GATE, SSC, Banking, Railways, CAT, CLAT, and CA with timed
          Computer-Based Tests, diagram-illustrated questions, previous-year exam tags, and
          Bloom&apos;s Taxonomy difficulty tracking.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm text-[#5A6570] tabular-nums">
          <span className="font-semibold text-[#1C1E21] whitespace-nowrap">
            {categories.length} Exam Streams
          </span>
          <span className="hidden sm:inline text-[#C5D1D4]" aria-hidden="true">·</span>
          <span className="font-semibold text-[#1C1E21] whitespace-nowrap">
            {totalTracks} Mock Papers
          </span>
          <span className="hidden sm:inline text-[#C5D1D4]" aria-hidden="true">·</span>
          <span className="font-semibold text-[#1C1E21] whitespace-nowrap">
            {totalQuestions} Practice MCQs
          </span>
          <span className="hidden sm:inline text-[#C5D1D4]" aria-hidden="true">·</span>
          <span className="font-semibold text-[#1C1E21] whitespace-nowrap">
            {pyqQuestionsCount} PYQ Items
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenQBankBuilder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Custom QBank Builder</span>
          </button>
          <button
            type="button"
            onClick={onStartMultiFormatTest}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#167C73] bg-[#EEF7F6] text-[#0F625A] hover:bg-[#167C73] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Try Multi-Format CBT (NAT · MSQ · हिन्दी)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean linked ClassTurn ERP Student Identity line */}
        <p className="mt-4 text-xs text-[#5A6570] tabular-nums">
          <span>Enrolled Student: </span>
          <strong className="font-semibold text-[#1C1E21]">{erpStudent.studentName}</strong>
          <span className="mx-1.5 text-[#C5D1D4]" aria-hidden="true">·</span>
          <span>Roll {erpStudent.rollNumber}</span>
          <span className="mx-1.5 text-[#C5D1D4]" aria-hidden="true">·</span>
          <span>Batch {erpStudent.batchCode}</span>
          <span className="mx-1.5 text-[#C5D1D4]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('erp')}
            className="font-semibold text-[#167C73] hover:underline"
          >
            ClassTurn ERP Linked
          </button>
        </p>
      </section>

      {/* ClassTurn Verified Textbook MCQ Bank Spotlight (auto-synced live!) */}
      {preparedBankIndex && preparedBankIndex.books.length > 0 && (
        <section
          aria-labelledby="verified-bank-heading"
          className="mb-12 rounded-2xl border border-[#CED0D4] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#E4E6EB]">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#167C73] mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ClassTurn Verified Textbook MCQ Bank · Auto-Synced Live</span>
              </p>
              <h2 id="verified-bank-heading" className="font-display font-bold text-xl text-[#1C1E21]">
                Blind-Verified MCQs with 100% Original Copyright-Free SVGs
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-[#F0F2F5] border border-[#CED0D4] text-[#1C1E21]">
                {preparedBankIndex.totalQuestions} Verified MCQs
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F0F2F5] border border-[#CED0D4] text-[#167C73]">
                {preparedBankIndex.totalUniqueSvgs} Original SVGs
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {preparedBankIndex.books.map((book) => (
              <article
                key={book.subjectId}
                className="rounded-xl border border-[#CED0D4] bg-[#F7F8FA] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold text-[#167C73] uppercase tracking-wide">
                      {book.subject} · {book.markingScheme.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#65676B] tabular-nums">
                      {book.totalChunksCompleted}/{book.totalChunksInBook} chunks done
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#1C1E21] mb-1.5">
                    {book.title}
                  </h3>
                  <p className="text-xs text-[#65676B] mb-3 tabular-nums">
                    {book.totalQuestions} MCQs · {book.blindVerifiedCount} ✓ Blind-Verified ·{' '}
                    {book.totalUniqueSvgs} unique vector diagrams · EN + हिन्दी
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {book.chapters.map((ch) => (
                      <span
                        key={ch.chapterCode}
                        className="px-2 py-0.5 rounded bg-white border border-[#CED0D4] text-[11px] font-medium text-[#1C1E21] tabular-nums"
                      >
                        {ch.chapterCode}: {ch.questionCount} Qs
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4E6EB]">
                  <button
                    type="button"
                    onClick={() => onStartPreparedBook(book, 'practice')}
                    className="flex-1 min-w-[140px] py-2 px-3.5 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Practice Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartPreparedBook(book, 'exam')}
                    className="flex-1 min-w-[140px] py-2 px-3.5 rounded-lg border border-[#167C73] bg-white text-[#167C73] hover:bg-[#F0F2F5] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Timed CBT Mock
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPreparedBook(book)}
                    className="inline-flex items-center gap-1 py-2 px-3 rounded-lg border border-[#CED0D4] bg-white text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] text-xs font-semibold transition-colors whitespace-nowrap"
                    title="Export verified JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ClassTurn Signature 3-Module Card Row */}
      <section aria-label="Core portal modules" className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-16">
        {/* Card 1: All-India Exam Catalog */}
        <article className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-6 sm:p-7 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-[#167C73] tabular-nums">
                {categories.length} Streams · {totalTracks} Papers
              </span>
            </div>
            <h2 className="font-display font-bold text-xl text-[#167C73] mb-2.5">
              All-India Exam Catalog
            </h2>
            <p className="text-sm text-[#5A6570] leading-relaxed mb-5">
              Drill down by Exam Category, Branch, Subject, and Topic to launch timed CBT exams or
              instant-feedback practice with official negative marking.
            </p>
            <ul className="space-y-2.5 text-sm text-[#1C1E21] mb-7">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Filter by Easy, Medium, and Hard (Bloom&apos;s L1–L6)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Authentic negative marking (+4/-1, +2/-0.66, +1/-0.25)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Previously Asked (PYQ) year tags on exam questions</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="w-full py-3 px-5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#167C73]"
          >
            <span>Browse Exam Catalog</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </article>

        {/* Card 2: Visual Diagrams & PYQ Practice */}
        <article className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-6 sm:p-7 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-[#167C73] tabular-nums">
                {visualQuestionsCount} Visual · {advancedFormatCount} Multi-Format
              </span>
            </div>
            <h2 className="font-display font-bold text-xl text-[#167C73] mb-2.5">
              Visual, NAT, MSQ &amp; Bilingual CBT
            </h2>
            <p className="text-sm text-[#5A6570] leading-relaxed mb-5">
              Solve diagram-rich Physics, Biology, GATE NAT/MSQ, DI tables, and bilingual Hindi
              questions with a built-in GATE scientific calculator and option-by-option rationales.
            </p>
            <ul className="space-y-2.5 text-sm text-[#1C1E21] mb-7">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Zoomable scientific diagrams &amp; virtual GATE calculator</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>NAT numeric keypad, MSQ multi-select &amp; DI caselets</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Instant English / EN + हिन्दी toggle &amp; PYQ year tags</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={onStartVisualPyqPractice}
            className="w-full py-3 px-5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#167C73]"
          >
            <span>Practice Visual &amp; PYQ MCQs</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </article>

        {/* Card 3: Student Performance & ERP Monitoring */}
        <article className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-6 sm:p-7 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-[#167C73] tabular-nums">
                {completedAttemptsCount > 0
                  ? `${completedAttemptsCount} Attempts Tracked`
                  : 'ERP Mentor Sync Ready'}
              </span>
            </div>
            <h2 className="font-display font-bold text-xl text-[#167C73] mb-2.5">
              Performance &amp; Mentor ERP Sync
            </h2>
            <p className="text-sm text-[#5A6570] leading-relaxed mb-5">
              Track accuracy across subjects, Easy/Medium/Hard Bloom&apos;s levels, and missed
              questions while sharing live readiness reports with ClassTurn ERP mentors.
            </p>
            <ul className="space-y-2.5 text-sm text-[#1C1E21] mb-7">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Per-question pacing (Optimal, Rushed, Overtime) &amp; Percentile</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>Bloom&apos;s mastery, mistake revision &amp; bookmarked notebook</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#167C73] shrink-0 mt-0.5" />
                <span>CBT tab-switch integrity &amp; direct ClassTurn ERP mentor sync</span>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="w-full py-3 px-5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#167C73]"
          >
            <span>View My Performance Hub</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </article>
      </section>

      {/* Browse All Indian Exam Streams Grid */}
      <section aria-labelledby="streams-heading" className="pt-4 border-t border-[#E2E8EA]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 pt-6">
          <div>
            <h2 id="streams-heading" className="font-display font-bold text-2xl text-[#1C1E21]">
              Select an Indian Exam Stream
            </h2>
            <p className="text-sm text-[#5A6570] mt-1">
              Choose any category to explore branches, Bloom&apos;s difficulty filters, PYQ tags,
              and timed mock tests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-sm font-semibold text-[#167C73] hover:text-[#0F625A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.iconName];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group text-left bg-white rounded-xl border border-[#DCE5E4] hover:border-[#167C73] p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#EEF7F6] text-[#167C73] flex items-center justify-center mb-4 group-hover:bg-[#167C73] group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-[#1C1E21] group-hover:text-[#167C73] transition-colors mb-1">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#5A6570] mb-3">{cat.tagline}</p>
                  <p className="text-xs text-[#5A6570] leading-relaxed line-clamp-2">
                    {cat.targetExams.join(' · ')}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#F0F4F5] flex items-center justify-between text-xs font-semibold text-[#167C73]">
                  <span>Open Stream</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
