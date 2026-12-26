import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Info,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type {
  CommercialStatus,
  ExamCategory,
  ExamCategoryId,
  McqQuestion,
  OpenMcqSource,
} from '../types/portal';
import { SAMPLE_IMPORT_PACK_JSON } from '../data/openSources';
import {
  filterOpenSources,
  parseImportedMcqJson,
  serializeOpenSourcesToCsv,
} from '../utils/examEngine';

interface OpenSourcesViewProps {
  sources: OpenMcqSource[];
  categories: ExamCategory[];
  importedCount: number;
  onImportQuestions: (newQuestions: McqQuestion[]) => void;
  onLaunchImportedPractice: () => void;
}

const STATUS_META: Record<
  CommercialStatus,
  { label: string; colorClass: string; icon: 'check' | 'info' | 'warn' }
> = {
  'commercial-free': {
    label: 'Commercial OK (Permissive)',
    colorClass: 'text-[#059669]',
    icon: 'check',
  },
  'attribution-required': {
    label: 'Commercial OK (Attribution Required)',
    colorClass: 'text-[#167C73]',
    icon: 'check',
  },
  'share-alike': {
    label: 'Commercial OK (ShareAlike CC-BY-SA)',
    colorClass: 'text-[#0369A1]',
    icon: 'info',
  },
  'verify-terms': {
    label: 'Do NOT Use Commercially (Caution)',
    colorClass: 'text-[#B91C1C]',
    icon: 'warn',
  },
};

export function OpenSourcesView({
  sources,
  categories,
  importedCount,
  onImportQuestions,
  onLaunchImportedPractice,
}: OpenSourcesViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExamCategoryId | 'all'>('all');
  const [commercialFilter, setCommercialFilter] = useState<
    'all' | 'commercial-safe' | CommercialStatus
  >('commercial-safe');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Import JSON Modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  const filteredSources = useMemo(
    () =>
      filterOpenSources(sources, {
        query,
        categoryId: categoryFilter,
        commercialFilter,
      }),
    [sources, query, categoryFilter, commercialFilter]
  );

  const commercialClearedCount = useMemo(
    () => sources.filter((s) => s.commercialStatus !== 'verify-terms').length,
    [sources]
  );

  const handleCopyUrl = (source: OpenMcqSource) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(source.url).catch(() => {});
    }
    setCopiedId(source.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === source.id ? null : curr)), 1800);
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = serializeOpenSourcesToCsv(filteredSources);
    triggerDownload(csv, 'classturn-open-indian-mcq-sources.csv', 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    triggerDownload(
      JSON.stringify(filteredSources, null, 2),
      'classturn-open-indian-mcq-sources.json',
      'application/json'
    );
  };

  const handleSubmitImport = () => {
    setImportError(null);
    setImportSuccessMsg(null);
    const parsed = parseImportedMcqJson(jsonInput);
    if (!parsed.ok) {
      setImportError(parsed.error ?? 'Failed to parse JSON MCQ pack.');
      return;
    }
    onImportQuestions(parsed.questions);
    setImportSuccessMsg(
      `Imported ${parsed.questions.length} open-licensed MCQs into your live ClassTurn exam bank.`
    );
    setJsonInput('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-2">
            Commercial-Safe Open Data Directory · All Indian Exams &amp; Branches
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21] text-balance">
            Free &amp; Commercially Usable MCQ Datasets for India
          </h1>
          <p className="text-sm text-[#5A6570] leading-relaxed mt-2">
            Verified directory of open-licensed MCQ repositories (MIT, Apache-2.0, CC0 Public
            Domain, CC-BY 4.0, CC-BY-SA 4.0, and Official Govt PYQs) mapped to UPSC, JEE, NEET,
            GATE, SSC, Railways, Banking, CAT, CLAT, CA, and UGC NET — plus commercial copyright
            warnings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE5E4] bg-white hover:border-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#167C73]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE5E4] bg-white hover:border-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-[#167C73]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportSuccessMsg(null);
              setImportModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON MCQ Pack</span>
          </button>
        </div>
      </section>

      {/* Commercial Licensing Quick Playbook */}
      <section
        aria-label="Commercial licensing playbook"
        className="bg-[#F8FAFB] rounded-2xl border border-[#DCE5E4] p-5 sm:p-6 mb-8 grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div>
          <h2 className="font-display font-bold text-sm text-[#167C73] mb-1.5">
            1. Zero-Restriction Commercial Core
          </h2>
          <p className="text-xs text-[#5A6570] leading-relaxed">
            Prioritize <strong className="text-[#1C1E21]">MIT</strong> (MMLU, MMLU-Pro, GSM8K,
            JEEBench), <strong className="text-[#1C1E21]">Apache-2.0</strong> (AQuA-RAT 100k,
            MedMCQA 193k, OpenBookQA), and <strong className="text-[#1C1E21]">CC0</strong>{' '}
            (Wikidata India GK, India Code Bare Acts). All allow ads, paid subscriptions, and SaaS
            licensing.
          </p>
        </div>
        <div>
          <h2 className="font-display font-bold text-sm text-[#167C73] mb-1.5">
            2. Attribution &amp; Official Indian PYQs
          </h2>
          <p className="text-xs text-[#5A6570] leading-relaxed">
            <strong className="text-[#1C1E21]">CC-BY 4.0</strong> (OpenStax, DIKSHA/NROER OER) and{' '}
            <strong className="text-[#1C1E21]">Official Govt PYQs</strong> (UPSC, NTA, IIT GATE,
            SSC) are commercially usable when you include upstream attribution and author your own
            original explanations.
          </p>
        </div>
        <div>
          <h2 className="font-display font-bold text-sm text-[#B91C1C] mb-1.5">
            3. Strictly Avoid in Commercial Portals
          </h2>
          <p className="text-xs text-[#5A6570] leading-relaxed">
            Never scrape proprietary portals (Testbook, Sanfoundry, IndiaBIX, GeeksforGeeks) and
            exclude <strong className="text-[#1C1E21]">CC-BY-NC</strong> (Non-Commercial) datasets
            such as SciQ if your portal runs ads or paid plans.
          </p>
        </div>
      </section>

      {/* Imported Custom Pack Banner (if user imported questions) */}
      {importedCount > 0 && (
        <div className="mb-6 bg-[#EEF7F6] border border-[#C5E2DF] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#0F625A] font-medium tabular-nums">
            You have imported <strong>{importedCount} custom open-license MCQs</strong> into the
            live question bank.
          </p>
          <button
            type="button"
            onClick={onLaunchImportedPractice}
            className="px-3.5 py-1.5 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold whitespace-nowrap"
          >
            Practice Imported Questions
          </button>
        </div>
      )}

      {/* Filters & Search Bar */}
      <section
        aria-label="Filter open MCQ sources"
        className="bg-white rounded-2xl border border-[#DCE5E4] p-4 sm:p-5 mb-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="sources-search" className="sr-only">
              Search free MCQ datasets by exam, license, or provider
            </label>
            <Search
              className="w-4 h-4 text-[#7C8994] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="sources-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search datasets by exam, branch, or license (e.g., MIT, GATE, NEET, AQuA, UPSC, Apache)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE5E4] bg-[#F8FAFB] focus:bg-white text-sm text-[#1C1E21] placeholder:text-[#7C8994] focus:outline-none focus:border-[#167C73]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sources-category-select" className="sr-only">
              Filter by Indian exam category
            </label>
            <select
              id="sources-category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ExamCategoryId | 'all')}
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE5E4] bg-white text-sm text-[#1C1E21] font-medium focus:outline-none focus:border-[#167C73]"
            >
              <option value="all">All Indian Exam Streams</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* License Clearance Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            role="group"
            aria-label="Filter by commercial license clearance"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
          >
            {(
              [
                { id: 'commercial-safe', label: `Commercial OK (${commercialClearedCount})` },
                { id: 'all', label: `All Sources (${sources.length})` },
                { id: 'commercial-free', label: 'MIT / Apache / CC0' },
                { id: 'attribution-required', label: 'CC-BY / Official PYQ' },
                { id: 'share-alike', label: 'CC-BY-SA' },
                { id: 'verify-terms', label: 'Caution / Avoid' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCommercialFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  commercialFilter === tab.id
                    ? 'bg-[#167C73] text-white'
                    : 'text-[#5A6570] hover:text-[#1C1E21]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#5A6570] tabular-nums">
            Showing <strong className="text-[#1C1E21]">{filteredSources.length}</strong> of{' '}
            {sources.length} verified sources
          </p>
        </div>
      </section>

      {/* Dataset Cards List */}
      {filteredSources.length === 0 ? (
        <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-10 text-center">
          <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
            No open MCQ datasets matched your filter
          </p>
          <p className="text-sm text-[#5A6570] mb-4">
            Reset filters to view all {sources.length} Indian exam MCQ repositories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
              setCommercialFilter('all');
            }}
            className="px-4 py-2 rounded-lg bg-[#167C73] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredSources.map((src) => {
            const meta = STATUS_META[src.commercialStatus];
            return (
              <article
                key={src.id}
                className="bg-white rounded-2xl border border-[#DCE5E4] p-6 flex flex-col justify-between shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
              >
                <div>
                  {/* Clean unboxed top metadata line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                    <span className={`inline-flex items-center gap-1 font-semibold ${meta.colorClass}`}>
                      {meta.icon === 'check' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      {meta.icon === 'info' && <Info className="w-3.5 h-3.5 shrink-0" />}
                      {meta.icon === 'warn' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                      <span>{meta.label}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#1C1E21]">
                      {src.questionCount}
                    </span>
                  </div>

                  <h2 className="font-display font-bold text-lg text-[#1C1E21] mb-1">
                    {src.name}
                  </h2>

                  <p className="text-xs text-[#5A6570] mb-3">
                    <span>{src.provider}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#167C73]">{src.license}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{src.formats.join(' / ')}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{src.hasExplanations ? 'Includes Solutions' : 'Write Own Solutions'}</span>
                  </p>

                  <p className="text-sm text-[#5A6570] leading-relaxed mb-4">{src.summary}</p>

                  <div className="space-y-2 text-xs mb-5">
                    <p className="text-[#1C1E21]">
                      <span className="font-semibold text-[#167C73]">Mapped Indian Exams: </span>
                      {src.branchesAndExams.join(' · ')}
                    </p>
                    <p className="text-[#5A6570]">
                      <span className="font-semibold text-[#1C1E21]">Commercial Clearance: </span>
                      {src.commercialNote}
                    </p>
                    <p className="text-[#5A6570]">
                      <span className="font-semibold text-[#1C1E21]">Integration Tip: </span>
                      {src.integrationTip}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EEF2F3] flex flex-wrap items-center justify-between gap-2.5">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167C73] hover:text-[#0F625A] hover:underline"
                  >
                    <span>Open Repository / Dataset</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(src)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5E4] hover:border-[#167C73] text-xs font-medium text-[#1C1E21] transition-colors whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#167C73]" />
                    <span>{copiedId === src.id ? 'URL Copied' : 'Copy Source URL'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Custom JSON MCQ Pack Importer Modal */}
      {importModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
          className="fixed inset-0 z-50 bg-[#1C1E21]/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#DCE5E4] max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2
                  id="import-modal-title"
                  className="font-display font-bold text-xl text-[#1C1E21]"
                >
                  Import Open-License JSON MCQ Pack
                </h2>
                <p className="text-xs text-[#5A6570] mt-1">
                  Paste any JSON array of 4-option MCQs converted from MedMCQA, AQuA-RAT, MMLU,
                  OpenStax, or official Indian exam PYQs to add them directly to this portal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                aria-label="Close import modal"
                className="p-1.5 rounded-lg text-[#5A6570] hover:bg-[#F3F6F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="mcq-json-textarea" className="text-xs font-semibold text-[#1C1E21]">
                MCQ JSON Array
              </label>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(SAMPLE_IMPORT_PACK_JSON);
                  setImportError(null);
                  setImportSuccessMsg(null);
                }}
                className="text-xs font-semibold text-[#167C73] hover:underline"
              >
                Load Sample 3-Question Open Pack
              </button>
            </div>

            <textarea
              id="mcq-json-textarea"
              rows={10}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='[{"question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "categoryId": "gate", "examId": "gate-cse", "subject": "Algorithms", "explanation": "...", "license": "MIT"}]'
              className="w-full p-3.5 rounded-xl border border-[#DCE5E4] bg-[#F8FAFB] focus:bg-white font-mono-tabular text-xs text-[#1C1E21] focus:outline-none focus:border-[#167C73] mb-3"
            />

            {importError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
              >
                {importError}
              </div>
            )}

            {importSuccessMsg && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] flex flex-wrap items-center justify-between gap-2"
              >
                <span>{importSuccessMsg}</span>
                <button
                  type="button"
                  onClick={() => {
                    setImportModalOpen(false);
                    onLaunchImportedPractice();
                  }}
                  className="px-3 py-1 rounded-md bg-[#059669] text-white font-semibold"
                >
                  Start Practice Now
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DCE5E4] text-sm font-semibold text-[#1C1E21] hover:bg-[#F8FAFB]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSubmitImport}
                className="px-4 py-2 rounded-lg bg-[#167C73] hover:bg-[#0F625A] text-white text-sm font-semibold"
              >
                Validate &amp; Import MCQs
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
