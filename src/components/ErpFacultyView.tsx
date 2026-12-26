import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  Link2,
  Loader2,
  MessageSquareWarning,
  Send,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  ErpIntegrationConfig,
  ErpRole,
  ErpStudentContext,
  ErpSyncRecord,
  McqQuestion,
  OpenMcqSource,
  QuestionIssueReport,
  TestAttemptResult,
  UniformMcqBatchPayload,
} from '../types/portal';
import { computeStudentPerformanceProfile } from '../utils/examEngine';
import {
  buildErpAttemptPayload,
  buildErpDeepLinkUrl,
  getMentorAlertLevel,
  serializeErpGradebookCsv,
} from '../utils/erpBridge';
import { DriveSyncView } from './DriveSyncView';

interface ErpFacultyViewProps {
  attempts: TestAttemptResult[];
  allQuestions: McqQuestion[];
  erpStudent: ErpStudentContext;
  erpConfig: ErpIntegrationConfig;
  erpSyncLog: ErpSyncRecord[];
  issueReports: QuestionIssueReport[];
  onToggleIssueReportStatus: (reportId: string) => void;
  onUpdateErpStudent: (next: ErpStudentContext) => void;
  onUpdateErpConfig: (next: ErpIntegrationConfig) => void;
  onSyncLatestToErp: () => Promise<{ ok: boolean; statusText: string }>;
  // Internal Admin Content Bank & Drive Sync props
  isCheckingAuth: boolean;
  needsAuth: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  rememberedEmail: string | null;
  driveUser: User | null;
  driveToken: string | null;
  onDriveSignIn: () => void;
  onDriveSignOut: () => void;
  onDriveAuthExpired: (message: string) => void;
  batches: UniformMcqBatchPayload[];
  openSources: OpenMcqSource[];
  onLoadDriveQuestions: (batchTitle: string, questions: McqQuestion[]) => void;
  onAddLiveBatch: (batch: UniformMcqBatchPayload, questions: McqQuestion[]) => void;
  onLaunchBatchTest: (batch: UniformMcqBatchPayload) => void;
}

type ErpSubTab = 'monitor' | 'connector' | 'content-drive';

interface CohortStudentRow {
  studentId: string;
  studentName: string;
  rollNumber: string;
  batchCode: string;
  mentorName: string;
  testsCompleted: number;
  avgAccuracy: number;
  avgPercentage: number;
  easyAcc: number | null;
  mediumAcc: number | null;
  hardAcc: number | null;
  status: 'On Track' | 'Review Recommended' | 'Mentor Intervention Needed';
  isLiveSession?: boolean;
}

const REFERENCE_COHORT_STUDENTS: CohortStudentRow[] = [
  {
    studentId: 'CT-STU-2026-1018',
    studentName: 'Ananya Reddy',
    rollNumber: '26NEET1018',
    batchCode: 'NEET-2026-B2',
    mentorName: 'Dr. K. Padmavathi',
    testsCompleted: 14,
    avgAccuracy: 84,
    avgPercentage: 78,
    easyAcc: 92,
    mediumAcc: 81,
    hardAcc: 69,
    status: 'On Track',
  },
  {
    studentId: 'CT-STU-2026-1027',
    studentName: 'Rohan Deshmukh',
    rollNumber: '26JEE1027',
    batchCode: 'JEE-2026-A1',
    mentorName: 'Dr. R. Subramanian',
    testsCompleted: 9,
    avgAccuracy: 64,
    avgPercentage: 54,
    easyAcc: 82,
    mediumAcc: 61,
    hardAcc: 42,
    status: 'Review Recommended',
  },
  {
    studentId: 'CT-STU-2026-1055',
    studentName: 'Meera Krishnan',
    rollNumber: '26UPSC1055',
    batchCode: 'UPSC-2026-C1',
    mentorName: 'Prof. S. Venkataraman',
    testsCompleted: 11,
    avgAccuracy: 79,
    avgPercentage: 72,
    easyAcc: 89,
    mediumAcc: 76,
    hardAcc: 64,
    status: 'On Track',
  },
  {
    studentId: 'CT-STU-2026-1089',
    studentName: 'Karthik Nair',
    rollNumber: '26GATE1089',
    batchCode: 'GATE-2026-CS',
    mentorName: 'Prof. V. Kulkarni',
    testsCompleted: 6,
    avgAccuracy: 44,
    avgPercentage: 36,
    easyAcc: 68,
    mediumAcc: 41,
    hardAcc: 22,
    status: 'Mentor Intervention Needed',
  },
];

export function ErpFacultyView({
  attempts,
  allQuestions,
  erpStudent,
  erpConfig,
  erpSyncLog,
  issueReports,
  onToggleIssueReportStatus,
  onUpdateErpStudent,
  onUpdateErpConfig,
  onSyncLatestToErp,
  isCheckingAuth,
  needsAuth,
  isSigningIn,
  authNotice,
  rememberedEmail,
  driveUser,
  driveToken,
  onDriveSignIn,
  onDriveSignOut,
  onDriveAuthExpired,
  batches,
  openSources,
  onLoadDriveQuestions,
  onAddLiveBatch,
  onLaunchBatchTest,
}: ErpFacultyViewProps) {
  const [subTab, setSubTab] = useState<ErpSubTab>('monitor');
  const [activeRole, setActiveRole] = useState<ErpRole>('mentor');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  const [studentDraft, setStudentDraft] = useState<ErpStudentContext>(erpStudent);
  const [configDraft, setConfigDraft] = useState<ErpIntegrationConfig>(erpConfig);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSyncingErp, setIsSyncingErp] = useState(false);
  const [syncResultBanner, setSyncResultBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const liveProfile = useMemo(
    () => computeStudentPerformanceProfile(attempts, allQuestions),
    [attempts, allQuestions]
  );

  const liveTotalTabSwitches = useMemo(
    () => attempts.reduce((sum, a) => sum + (a.tabSwitchCount ?? 0), 0),
    [attempts]
  );

  const openIssueCount = useMemo(
    () => issueReports.filter((r) => r.status === 'Open').length,
    [issueReports]
  );

  const liveRow: CohortStudentRow = useMemo(() => {
    const easyStat = liveProfile.bloomsStats?.find((b) => b.tier === 'Easy');
    const medStat = liveProfile.bloomsStats?.find((b) => b.tier === 'Medium');
    const hardStat = liveProfile.bloomsStats?.find((b) => b.tier === 'Hard');
    const easy = easyStat && easyStat.attempted > 0 ? easyStat.accuracy : null;
    const med = medStat && medStat.attempted > 0 ? medStat.accuracy : null;
    const hard = hardStat && hardStat.attempted > 0 ? hardStat.accuracy : null;
    const status =
      liveProfile.totalTests === 0
        ? 'Review Recommended'
        : getMentorAlertLevel(liveProfile.avgAccuracy, liveProfile.bestPercentage);

    return {
      studentId: erpStudent.studentId,
      studentName: erpStudent.studentName,
      rollNumber: erpStudent.rollNumber,
      batchCode: erpStudent.batchCode,
      mentorName: erpStudent.mentorName,
      testsCompleted: liveProfile.totalTests,
      avgAccuracy: liveProfile.avgAccuracy,
      avgPercentage: liveProfile.bestPercentage,
      easyAcc: easy,
      mediumAcc: med,
      hardAcc: hard,
      status,
      isLiveSession: true,
    };
  }, [erpStudent, liveProfile]);

  const allCohortRows = useMemo(
    () => [liveRow, ...REFERENCE_COHORT_STUDENTS],
    [liveRow]
  );

  const batchOptions = useMemo(
    () => Array.from(new Set(allCohortRows.map((r) => r.batchCode))),
    [allCohortRows]
  );

  const filteredRows = useMemo(() => {
    return allCohortRows.filter((row) => {
      if (batchFilter !== 'ALL' && row.batchCode !== batchFilter) return false;
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      return true;
    });
  }, [allCohortRows, batchFilter, statusFilter]);

  const deepLinkUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://mcq.classturn.com';
    return buildErpDeepLinkUrl(origin, studentDraft, configDraft.webhookUrl);
  }, [studentDraft, configDraft.webhookUrl]);

  const samplePayloadJson = useMemo(() => {
    const latest = attempts[0];
    if (latest) {
      return JSON.stringify(buildErpAttemptPayload(latest, studentDraft), null, 2);
    }
    return JSON.stringify(
      {
        schemaVersion: 'classturn-erp-attempt-v1',
        eventType: 'mcq.attempt.completed',
        institutionCode: studentDraft.institutionCode,
        student: {
          studentId: studentDraft.studentId,
          studentName: studentDraft.studentName,
          rollNumber: studentDraft.rollNumber,
          batchCode: studentDraft.batchCode,
          mentorName: studentDraft.mentorName,
        },
        assessment: {
          examName: 'Visual Diagrams, PYQ & Bloom’s Taxonomy CBT',
          score: 36,
          maxScore: 48,
          accuracy: 83.33,
        },
        bloomsCognitiveBreakdown: [
          { tier: 'Easy', accuracy: 100 },
          { tier: 'Medium', accuracy: 80 },
          { tier: 'Hard', accuracy: 66.67 },
        ],
        mentorAlertLevel: 'On Track',
      },
      null,
      2
    );
  }, [attempts, studentDraft]);

  const handleSaveErpSettings = () => {
    onUpdateErpStudent(studentDraft);
    onUpdateErpConfig(configDraft);
    setSavedNotice('ClassTurn ERP student binding and webhook settings saved.');
    window.setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleCopyDeepLink = async () => {
    try {
      await navigator.clipboard.writeText(deepLinkUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked in sandboxed context; leave URL selectable in input
    }
  };

  const handleTriggerErpSync = async () => {
    setIsSyncingErp(true);
    setSyncResultBanner(null);
    try {
      const res = await onSyncLatestToErp();
      setSyncResultBanner({ ok: res.ok, text: res.statusText });
    } finally {
      setIsSyncingErp(false);
    }
  };

  const handleDownloadErpCsv = () => {
    const csv = serializeErpGradebookCsv(erpStudent, attempts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classturn_erp_gradebook_${erpStudent.batchCode}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const toggleFlagStudent = (studentId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Top Faculty & ERP Header */}
      <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 mb-7">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-1">
            ClassTurn ERP Integration · Institution {erpStudent.institutionCode}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            Faculty, Mentor &amp; ClassTurn ERP Hub
          </h1>
          <p className="text-sm text-[#5A6570] mt-1 max-w-2xl">
            Monitor student exam accuracy across subjects and Bloom&apos;s cognitive levels, connect
            this MCQ portal directly to your ClassTurn ERP via deep links or webhooks, and manage
            institutional question banks privately.
          </p>
        </div>

        {/* Workspace Sub-Tab Navigation */}
        <div
          role="tablist"
          aria-label="Faculty and ERP workspace sections"
          className="inline-flex flex-wrap sm:flex-nowrap items-center p-1 bg-[#F3F6F7] rounded-xl border border-[#DCE5E4] self-start xl:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'monitor'}
            onClick={() => setSubTab('monitor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'monitor'
                ? 'bg-[#167C73] text-white'
                : 'text-[#5A6570] hover:text-[#1C1E21]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Mentor Monitor</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'connector'}
            onClick={() => setSubTab('connector')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'connector'
                ? 'bg-[#167C73] text-white'
                : 'text-[#5A6570] hover:text-[#1C1E21]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>ERP Link &amp; Webhook</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'content-drive'}
            onClick={() => setSubTab('content-drive')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'content-drive'
                ? 'bg-[#167C73] text-white'
                : 'text-[#5A6570] hover:text-[#1C1E21]'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Admin Drive Sync</span>
          </button>
        </div>
      </section>

      {/* SUB-TAB 1: MENTOR / FACULTY / ADMIN MONITORING */}
      {subTab === 'monitor' && (
        <div className="space-y-7">
          {/* Role & Filter Toolbar */}
          <section className="bg-white rounded-2xl border border-[#DCE5E4] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Monitoring role perspective"
                className="inline-flex items-center p-1 bg-[#F3F6F7] rounded-lg border border-[#E2E8EA]"
              >
                {(
                  [
                    { id: 'mentor', label: 'Mentor View' },
                    { id: 'faculty', label: 'Faculty View' },
                    { id: 'admin', label: 'ERP Admin View' },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setActiveRole(role.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeRole === role.id
                        ? 'bg-[#167C73] text-white'
                        : 'text-[#5A6570] hover:text-[#1C1E21]'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>

              <label htmlFor="erp-batch-filter" className="sr-only">
                Filter by student batch
              </label>
              <select
                id="erp-batch-filter"
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="ALL">All ERP Batches</option>
                {batchOptions.map((b) => (
                  <option key={b} value={b}>
                    Batch {b}
                  </option>
                ))}
              </select>

              <label htmlFor="erp-status-filter" className="sr-only">
                Filter by readiness status
              </label>
              <select
                id="erp-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="ALL">All Readiness States</option>
                <option value="On Track">On Track</option>
                <option value="Review Recommended">Review Recommended</option>
                <option value="Mentor Intervention Needed">Mentor Intervention Needed</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadErpCsv}
                disabled={attempts.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE5E4] hover:border-[#167C73] disabled:opacity-50 text-xs font-semibold text-[#1C1E21] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#167C73]" />
                <span>Export ERP Gradebook CSV</span>
              </button>

              <button
                type="button"
                onClick={handleTriggerErpSync}
                disabled={isSyncingErp || attempts.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
              >
                {isSyncingErp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Sync Latest Attempt to ERP</span>
              </button>
            </div>
          </section>

          {syncResultBanner && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs font-semibold ${
                syncResultBanner.ok
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                  : 'bg-[#EEF7F6] border-[#C5E2DF] text-[#0F625A]'
              }`}
            >
              {syncResultBanner.text}
            </div>
          )}

          {/* 4-KPI Monitoring Strip */}
          <section
            aria-label="ERP monitoring overview metrics"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums"
          >
            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <p className="text-xs text-[#5A6570] mb-1">Active Monitored Students</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
                {filteredRows.length}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                Role: {activeRole === 'mentor' ? 'Mentor' : activeRole === 'faculty' ? 'Faculty' : 'ERP Admin'}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <p className="text-xs text-[#5A6570] mb-1">Live Student Attempts</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
                {liveProfile.totalTests}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                {erpStudent.studentName} ({erpStudent.rollNumber})
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <p className="text-xs text-[#5A6570] mb-1">Intervention Flagged</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#B91C1C]">
                {
                  filteredRows.filter(
                    (r) =>
                      r.status === 'Mentor Intervention Needed' || flaggedIds.includes(r.studentId)
                  ).length
                }
              </p>
              <p className="text-xs text-[#5A6570] mt-1">Below 50% accuracy or mentor-flagged</p>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <p className="text-xs text-[#5A6570] mb-1">ERP Sync &amp; Proctoring</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#167C73]">
                {erpSyncLog.length}
              </p>
              <p className="text-xs text-[#5A6570] mt-1">
                Tab switches: {liveTotalTabSwitches} · Open Q-Flags: {openIssueCount}
              </p>
            </div>
          </section>

          {/* Cohort & Live Student Bloom's Readiness Table */}
          <section aria-labelledby="cohort-monitor-heading">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2
                id="cohort-monitor-heading"
                className="font-display font-bold text-xl text-[#1C1E21]"
              >
                Student Performance &amp; Bloom&apos;s Taxonomy Monitor
              </h2>
              <span className="text-xs text-[#5A6570]">
                Top row updates immediately when the active student submits any CBT test
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5E4] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFB] border-b border-[#E2E8EA] text-xs font-semibold text-[#5A6570]">
                    <th className="py-3.5 px-5">Student &amp; Roll No</th>
                    <th className="py-3.5 px-4">Batch &amp; Mentor</th>
                    <th className="py-3.5 px-4">Tests</th>
                    <th className="py-3.5 px-4">Overall Acc.</th>
                    <th className="py-3.5 px-4">Easy (L1–L2)</th>
                    <th className="py-3.5 px-4">Medium (L3–L4)</th>
                    <th className="py-3.5 px-4">Hard (L5–L6)</th>
                    <th className="py-3.5 px-4">Mentor Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F3] tabular-nums">
                  {filteredRows.map((row) => {
                    const isFlagged = flaggedIds.includes(row.studentId);
                    return (
                      <tr
                        key={row.studentId}
                        className={row.isLiveSession ? 'bg-[#EEF7F6]/45' : 'hover:bg-[#F8FAFB]/60'}
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-[#1C1E21]">
                            {row.studentName}
                            {row.isLiveSession && (
                              <span className="ml-2 text-xs font-semibold text-[#167C73]">
                                · Live Session
                              </span>
                            )}
                          </p>
                          <p className="text-xs font-mono-tabular text-[#5A6570]">
                            {row.rollNumber} · {row.studentId}
                            {row.isLiveSession && liveTotalTabSwitches > 0 && (
                              <span className="ml-1.5 text-[#DC2626] font-semibold">
                                · {liveTotalTabSwitches} tab switch(es)
                              </span>
                            )}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#1C1E21] text-xs">{row.batchCode}</p>
                          <p className="text-xs text-[#5A6570]">{row.mentorName}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-[#1C1E21]">
                          {row.testsCompleted}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular font-bold text-[#167C73]">
                          {row.testsCompleted > 0 ? `${row.avgAccuracy}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#1C1E21]">
                          {row.testsCompleted > 0 && row.easyAcc !== null ? `${row.easyAcc}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#1C1E21]">
                          {row.testsCompleted > 0 && row.mediumAcc !== null ? `${row.mediumAcc}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#1C1E21]">
                          {row.testsCompleted > 0 && row.hardAcc !== null ? `${row.hardAcc}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              row.status === 'On Track'
                                ? 'text-[#059669]'
                                : row.status === 'Review Recommended'
                                ? 'text-[#B45309]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {row.status === 'On Track' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : row.status === 'Review Recommended' ? (
                              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{row.status}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleFlagStudent(row.studentId)}
                            className={`text-xs font-semibold whitespace-nowrap ${
                              isFlagged
                                ? 'text-[#B91C1C] underline'
                                : 'text-[#167C73] hover:underline'
                            }`}
                          >
                            {isFlagged ? 'Flagged for 1:1' : 'Flag for Review'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* ERP Sync Activity Log */}
          <section aria-labelledby="erp-log-heading">
            <h2 id="erp-log-heading" className="font-display font-bold text-lg text-[#1C1E21] mb-3">
              Recent ClassTurn ERP Sync Events
            </h2>
            {erpSyncLog.length === 0 ? (
              <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-7 text-center text-sm text-[#5A6570]">
                No exam results have been dispatched to ClassTurn ERP yet. Complete a student test
                or click &ldquo;Sync Latest Attempt to ERP&rdquo; above to log a sync event.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#DCE5E4] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFB] border-b border-[#E2E8EA] font-semibold text-[#5A6570]">
                      <th className="py-3 px-4">Student Roll</th>
                      <th className="py-3 px-4">Exam Paper</th>
                      <th className="py-3 px-4">Score / Accuracy</th>
                      <th className="py-3 px-4">ERP Status</th>
                      <th className="py-3 px-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F3] tabular-nums">
                    {erpSyncLog.slice(0, 8).map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 px-4 font-mono-tabular font-semibold text-[#1C1E21]">
                          {entry.rollNumber}
                        </td>
                        <td className="py-3 px-4 text-[#1C1E21]">{entry.examName}</td>
                        <td className="py-3 px-4 font-mono-tabular text-[#167C73]">
                          {entry.score}/{entry.maxScore} ({entry.accuracy}%)
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#1C1E21]">{entry.status}</span>
                          {entry.note && (
                            <span className="block text-[11px] text-[#5A6570]">{entry.note}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#5A6570]">
                          {new Date(entry.syncedAt).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Student Question Issue Reports Queue */}
          <section aria-labelledby="issue-reports-heading">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2
                id="issue-reports-heading"
                className="font-display font-bold text-lg text-[#1C1E21] inline-flex items-center gap-2"
              >
                <MessageSquareWarning className="w-4 h-4 text-[#167C73]" />
                <span>Student Question Issue Reports ({issueReports.length})</span>
              </h2>
              <span className="text-xs text-[#5A6570] tabular-nums">
                {openIssueCount} open · Submitted directly from CBT Exam &amp; Practice screens
              </span>
            </div>

            {issueReports.length === 0 ? (
              <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-7 text-center text-sm text-[#5A6570]">
                No question errors or translation issues have been reported by students yet. When a
                student clicks &ldquo;Report&rdquo; inside any test, it appears here for faculty
                review.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#DCE5E4] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFB] border-b border-[#E2E8EA] font-semibold text-[#5A6570]">
                      <th className="py-3 px-4">Question &amp; Subject</th>
                      <th className="py-3 px-4">Issue Category</th>
                      <th className="py-3 px-4">Student Details</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F3] tabular-nums">
                    {issueReports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-[#F8FAFB]/60">
                        <td className="py-3 px-4 max-w-sm">
                          <p className="font-semibold text-[#1C1E21] line-clamp-1">
                            {rep.questionSnippet}
                          </p>
                          <p className="text-[11px] text-[#5A6570]">
                            {rep.subject} · {rep.examName} · ID: {rep.questionId}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#B45309]">{rep.reason}</p>
                          {rep.details && (
                            <p className="text-[11px] text-[#5A6570] mt-0.5 max-w-xs">
                              {rep.details}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#5A6570]">
                          <p className="font-medium text-[#1C1E21]">{rep.reportedBy}</p>
                          <p className="text-[11px]">
                            {new Date(rep.reportedAt).toLocaleString('en-IN')}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold ${
                              rep.status === 'Resolved' ? 'text-[#059669]' : 'text-[#DC2626]'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleIssueReportStatus(rep.id)}
                            className="text-xs font-semibold text-[#167C73] hover:underline whitespace-nowrap"
                          >
                            {rep.status === 'Resolved' ? 'Reopen' : 'Mark Resolved'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: CLASSTURN ERP CONNECTOR & WEBHOOK SETUP */}
      {subTab === 'connector' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 7 cols: Student Identity & ERP Webhook Settings */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE5E4] p-6 space-y-6">
            <div>
              <h2 className="font-display font-bold text-lg text-[#1C1E21] mb-1">
                ClassTurn ERP Student Binding &amp; Webhook Bridge
              </h2>
              <p className="text-xs text-[#5A6570] leading-relaxed">
                Link this MCQ portal to your ClassTurn ERP software using URL launch parameters,
                embedded iframe <span className="font-mono-tabular">postMessage</span> events, or
                direct REST webhook callbacks on every test submission.
              </p>
            </div>

            {savedNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]"
              >
                {savedNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="erp-student-name"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Student Full Name
                </label>
                <input
                  id="erp-student-name"
                  type="text"
                  value={studentDraft.studentName}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, studentName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
              <div>
                <label
                  htmlFor="erp-roll-number"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  ERP Roll Number
                </label>
                <input
                  id="erp-roll-number"
                  type="text"
                  value={studentDraft.rollNumber}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, rollNumber: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] font-mono-tabular text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
              <div>
                <label
                  htmlFor="erp-student-id"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  ERP Student ID
                </label>
                <input
                  id="erp-student-id"
                  type="text"
                  value={studentDraft.studentId}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, studentId: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] font-mono-tabular text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
              <div>
                <label
                  htmlFor="erp-batch-code"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Batch / Section Code
                </label>
                <input
                  id="erp-batch-code"
                  type="text"
                  value={studentDraft.batchCode}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, batchCode: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] font-mono-tabular text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
              <div>
                <label
                  htmlFor="erp-mentor-name"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Assigned Mentor / Faculty
                </label>
                <input
                  id="erp-mentor-name"
                  type="text"
                  value={studentDraft.mentorName}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, mentorName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
              <div>
                <label
                  htmlFor="erp-inst-code"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  Institution / Branch Code
                </label>
                <input
                  id="erp-inst-code"
                  type="text"
                  value={studentDraft.institutionCode}
                  onChange={(e) =>
                    setStudentDraft((s) => ({ ...s, institutionCode: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] font-mono-tabular text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#EEF2F3] space-y-4">
              <div>
                <label
                  htmlFor="erp-webhook-url"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1.5"
                >
                  ClassTurn ERP Results Webhook Endpoint (POST JSON)
                </label>
                <input
                  id="erp-webhook-url"
                  type="url"
                  value={configDraft.webhookUrl}
                  onChange={(e) =>
                    setConfigDraft((c) => ({ ...c, webhookUrl: e.target.value }))
                  }
                  placeholder="https://erp.classturn.com/api/v1/mcq-results"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5E4] font-mono-tabular text-xs text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configDraft.autoSyncOnSubmit}
                    onChange={(e) =>
                      setConfigDraft((c) => ({ ...c, autoSyncOnSubmit: e.target.checked }))
                    }
                    className="rounded border-[#DCE5E4] accent-[#167C73]"
                  />
                  <span>Auto-sync results to ClassTurn ERP on test submit</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E21] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configDraft.postMessageEnabled}
                    onChange={(e) =>
                      setConfigDraft((c) => ({ ...c, postMessageEnabled: e.target.checked }))
                    }
                    className="rounded border-[#DCE5E4] accent-[#167C73]"
                  />
                  <span>Emit iframe postMessage to parent ERP shell</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <a
                href={configDraft.erpBaseUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167C73] hover:underline"
              >
                <span>Open ClassTurn ERP Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleSaveErpSettings}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] text-white text-xs font-semibold transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Save ERP Link Configuration</span>
              </button>
            </div>
          </section>

          {/* Right 5 cols: Live Deep-Link URL & JSON Contract */}
          <section className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <h3 className="font-display font-bold text-sm text-[#167C73] mb-1.5">
                ERP Deep-Link Launch URL
              </h3>
              <p className="text-xs text-[#5A6570] mb-3 leading-relaxed">
                Point your ClassTurn ERP &ldquo;Take MCQ Test&rdquo; button to this URL pattern so
                each student&apos;s Roll No, Batch, and Mentor auto-bind on launch.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="ClassTurn ERP deep link URL"
                  value={deepLinkUrl}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#DCE5E4] bg-[#F8FAFB] font-mono-tabular text-[11px] text-[#1C1E21]"
                />
                <button
                  type="button"
                  onClick={handleCopyDeepLink}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#EEF7F6] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5E4] p-5">
              <h3 className="font-display font-bold text-sm text-[#167C73] mb-1.5">
                ERP Webhook / postMessage Payload (classturn-erp-attempt-v1)
              </h3>
              <pre className="p-3.5 rounded-xl bg-[#F8FAFB] border border-[#E2E8EA] font-mono-tabular text-[11px] text-[#1C1E21] overflow-x-auto max-h-80">
                {samplePayloadJson}
              </pre>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: ADMIN QUESTION BANK & GOOGLE DRIVE SYNC (PRIVATE TO ADMINS/FACULTY) */}
      {subTab === 'content-drive' && (
        <div className="-mx-4 sm:-mx-6 lg:-mx-8">
          <DriveSyncView
            isCheckingAuth={isCheckingAuth}
            needsAuth={needsAuth}
            isSigningIn={isSigningIn}
            authNotice={authNotice}
            rememberedEmail={rememberedEmail}
            user={driveUser}
            accessToken={driveToken}
            onSignIn={onDriveSignIn}
            onSignOut={onDriveSignOut}
            onAuthExpired={onDriveAuthExpired}
            batches={batches}
            openSources={openSources}
            onLoadDriveQuestions={onLoadDriveQuestions}
            onAddLiveBatch={onAddLiveBatch}
            onLaunchBatchTest={onLaunchBatchTest}
          />
        </div>
      )}
    </main>
  );
}
