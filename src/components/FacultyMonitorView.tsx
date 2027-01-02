import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  Plus,
  Search,
  Trash2,
  Users,
  AlertTriangle,
  X,
} from 'lucide-react';
import type {
  AssignedMcqTest,
  CampusUserAccount,
  QuestionIssueReport,
  TestAttemptResult,
  TestMode,
} from '../types/portal';
import { getCampusStudents } from '../utils/campusAuth';
import { cleanChapterTitle, type BankBookSummary } from '../utils/classturnBankLoader';
import { formatTimer } from '../utils/examEngine';

interface FacultyMonitorViewProps {
  facultyUser: CampusUserAccount;
  books: BankBookSummary[];
  allAttempts: TestAttemptResult[];
  assignedTests: AssignedMcqTest[];
  issueReports: QuestionIssueReport[];
  onCreateAssignment: (assignment: AssignedMcqTest) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onToggleIssueStatus: (reportId: string) => void;
  onInspectAttempt: (attempt: TestAttemptResult) => void;
}

type MonitorTab = 'students' | 'assign' | 'activity';

function csvCell(v: unknown): string {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function FacultyMonitorView({
  facultyUser,
  books,
  allAttempts,
  assignedTests,
  issueReports,
  onCreateAssignment,
  onDeleteAssignment,
  onToggleIssueStatus,
  onInspectAttempt,
}: FacultyMonitorViewProps) {
  const [subTab, setSubTab] = useState<MonitorTab>('students');
  const [deptFilter, setDeptFilter] = useState<'ALL' | 'CSE' | 'ECE' | 'MECH'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Assign test form state
  const [selBookId, setSelBookId] = useState<string>(books[0]?.subjectId ?? '');
  const [selChapter, setSelChapter] = useState<string>('ALL');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignMode, setAssignMode] = useState<TestMode>('exam');
  const [assignCount, setAssignCount] = useState<number>(15);
  const [assignDuration, setAssignDuration] = useState<number>(20);
  const [assignTarget, setAssignTarget] = useState<'ALL' | 'CSE' | 'ECE' | 'MECH'>('ALL');
  const [assignDue, setAssignDue] = useState('');
  const [assignNotice, setAssignNotice] = useState<string | null>(null);

  const students = useMemo(() => getCampusStudents(), []);

  const studentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((stu) => {
        if (deptFilter !== 'ALL' && !stu.department.toUpperCase().includes(deptFilter)) return false;
        if (!q) return true;
        return (
          stu.fullName.toLowerCase().includes(q) ||
          stu.code.toLowerCase().includes(q) ||
          stu.email.toLowerCase().includes(q)
        );
      })
      .map((stu) => {
        const stuAttempts = allAttempts.filter(
          (a) =>
            a.studentId === stu.id ||
            (a.rollNumber && a.rollNumber.toLowerCase() === stu.code.toLowerCase())
        );
        const totalTests = stuAttempts.length;
        const bestPct =
          totalTests > 0 ? Math.max(...stuAttempts.map((a) => a.percentage)) : 0;
        const totalAttemptedQ = stuAttempts.reduce((s, a) => s + a.attempted, 0);
        const totalCorrectQ = stuAttempts.reduce((s, a) => s + a.correct, 0);
        const avgAccuracy =
          totalAttemptedQ > 0 ? Math.round((totalCorrectQ / totalAttemptedQ) * 100) : 0;
        const totalDur = stuAttempts.reduce((s, a) => s + a.durationSeconds, 0);
        const avgTimeSec =
          totalAttemptedQ > 0 ? Math.round(totalDur / totalAttemptedQ) : 0;
        const totalSwitches = stuAttempts.reduce(
          (s, a) => s + (a.tabSwitchCount ?? 0),
          0
        );
        const status: 'Strong' | 'Developing' | 'Needs Focus' | 'Not Started' =
          totalTests === 0
            ? 'Not Started'
            : avgAccuracy >= 75
            ? 'Strong'
            : avgAccuracy >= 50
            ? 'Developing'
            : 'Needs Focus';
        return {
          student: stu,
          attempts: stuAttempts,
          totalTests,
          bestPct,
          avgAccuracy,
          avgTimeSec,
          totalSwitches,
          status,
        };
      });
  }, [students, allAttempts, deptFilter, search]);

  const classStats = useMemo(() => {
    const tracked = allAttempts;
    const totalAttemptedQ = tracked.reduce((s, a) => s + a.attempted, 0);
    const totalCorrectQ = tracked.reduce((s, a) => s + a.correct, 0);
    const avgAccuracy =
      totalAttemptedQ > 0 ? Math.round((totalCorrectQ / totalAttemptedQ) * 100) : null;
    const openIssues = issueReports.filter((r) => r.status === 'Open').length;
    return {
      totalStudents: students.length,
      totalSubmissions: tracked.length,
      avgAccuracy,
      activeAssignments: assignedTests.length,
      openIssues,
    };
  }, [students.length, allAttempts, assignedTests.length, issueReports]);

  const selectedBook = useMemo(
    () => books.find((b) => b.subjectId === selBookId) ?? books[0],
    [books, selBookId]
  );

  const selectedStudentRow = useMemo(
    () => studentRows.find((r) => r.student.id === selectedStudentId) ?? null,
    [studentRows, selectedStudentId]
  );

  const handleAssignSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;
    const isFull = selChapter === 'ALL';
    const ch = isFull
      ? undefined
      : selectedBook.chapters.find((c) => c.chapterCode === selChapter);
    const chLabel = ch
      ? `Ch ${ch.chapterNo}: ${cleanChapterTitle(ch.chapterTitle, ch.chapterCode)}`
      : '';
    const defaultTitle = isFull
      ? `${selectedBook.title} — Assessment`
      : `${selectedBook.title} · ${chLabel}`;
    const maxAvail = ch ? ch.questionCount : selectedBook.totalQuestions;
    const finalCount = Math.min(assignCount === 0 ? maxAvail : assignCount, maxAvail);

    const newAssignment: AssignedMcqTest = {
      id: `asgn-${Date.now()}`,
      title: assignTitle.trim() || defaultTitle,
      trackId: isFull
        ? `ct-bank-${selectedBook.subjectId}-full`
        : `ct-bank-${selectedBook.subjectId}-${selChapter}`,
      bookSubjectId: selectedBook.subjectId,
      bookTitle: selectedBook.title,
      chapterCode: isFull ? undefined : selChapter,
      mode: assignMode,
      questionCount: Math.max(1, finalCount),
      durationMinutes: Math.max(5, assignDuration),
      targetDepartment: assignTarget,
      assignedByName: facultyUser.fullName,
      assignedByEmail: facultyUser.email,
      assignedAt: new Date().toISOString(),
      dueDate: assignDue || undefined,
    };
    onCreateAssignment(newAssignment);
    setAssignTitle('');
    setAssignDue('');
    setAssignNotice(`Assigned "${newAssignment.title}" to ${assignTarget === 'ALL' ? 'all students' : `${assignTarget} students`}.`);
    window.setTimeout(() => setAssignNotice(null), 4000);
  };

  const handleExportCsv = () => {
    const headers = [
      'Student Name',
      'Roll Number',
      'Department',
      'Test Name',
      'Mode',
      'Score',
      'Max Score',
      'Accuracy %',
      'Duration (sec)',
      'Focus Switches',
      'Completed At',
    ];
    const rows = allAttempts.map((a) =>
      [
        a.studentName || 'Guest',
        a.rollNumber || '-',
        a.department || '-',
        a.examName,
        a.mode === 'exam' ? 'Mock Test' : 'Practice',
        a.score,
        a.maxScore,
        a.accuracy,
        a.durationSeconds,
        a.tabSwitchCount ?? 0,
        a.completedAt,
      ]
        .map(csvCell)
        .join(',')
    );
    const csv = [headers.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `classturn_mcq_gradebook_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-6 border-b border-[#E4E6EB]">
        <div>
          <p className="text-xs font-bold text-[#167C73] mb-1">
            Faculty Monitoring &amp; Assessment Control · {facultyUser.role}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            {facultyUser.fullName}
          </h1>
          <p className="text-xs text-[#65676B] mt-1">
            {facultyUser.department} · {facultyUser.email}
          </p>
        </div>

        <button
          type="button"
          disabled={allAttempts.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] hover:text-[#167C73] disabled:opacity-50 text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Gradebook</span>
        </button>
      </div>

      {/* Real KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-7 tabular-nums">
        <div className="rounded-2xl border border-[#CED0D4] bg-white p-4">
          <p className="text-xs text-[#65676B] mb-1">Enrolled Students</p>
          <p className="font-display font-extrabold text-2xl text-[#1C1E21]">
            {classStats.totalStudents}
          </p>
        </div>
        <div className="rounded-2xl border border-[#CED0D4] bg-white p-4">
          <p className="text-xs text-[#65676B] mb-1">Total Submissions</p>
          <p className="font-display font-extrabold text-2xl text-[#167C73]">
            {classStats.totalSubmissions}
          </p>
        </div>
        <div className="rounded-2xl border border-[#CED0D4] bg-white p-4">
          <p className="text-xs text-[#65676B] mb-1">Class Avg Accuracy</p>
          <p className="font-display font-extrabold text-2xl text-[#1C1E21]">
            {classStats.avgAccuracy === null ? '—' : `${classStats.avgAccuracy}%`}
          </p>
        </div>
        <div className="rounded-2xl border border-[#CED0D4] bg-white p-4">
          <p className="text-xs text-[#65676B] mb-1">Assigned Tests</p>
          <p className="font-display font-extrabold text-2xl text-[#167C73]">
            {classStats.activeAssignments}
          </p>
        </div>
        <div className="rounded-2xl border border-[#CED0D4] bg-white p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-[#65676B] mb-1">Open Issue Reports</p>
          <p className="font-display font-extrabold text-2xl text-[#B45309]">
            {classStats.openIssues}
          </p>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center p-1 bg-[#F0F2F5] rounded-xl border border-[#E4E6EB] mb-6">
        {(
          [
            { id: 'students', label: 'Student Tracking', icon: Users },
            { id: 'assign', label: 'Assign Tests', icon: ClipboardList },
            {
              id: 'activity',
              label: `Submissions & Issues (${allAttempts.length + classStats.openIssues})`,
              icon: AlertTriangle,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-[#167C73] text-white'
                  : 'text-[#65676B] hover:text-[#1C1E21]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: STUDENT TRACKING */}
      {subTab === 'students' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name, roll number, or email..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              />
            </div>

            <div className="inline-flex p-1 rounded-lg bg-[#F0F2F5] border border-[#E4E6EB]">
              {(['ALL', 'CSE', 'ECE', 'MECH'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDeptFilter(d)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                    deptFilter === d
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#CED0D4] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E4E6EB] text-xs font-semibold text-[#65676B]">
                  <th className="py-3 px-5">Student</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Tests</th>
                  <th className="py-3 px-4">Best %</th>
                  <th className="py-3 px-4">Avg Accuracy</th>
                  <th className="py-3 px-4">Avg Time/Q</th>
                  <th className="py-3 px-4">Switches</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB] tabular-nums">
                {studentRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-[#F7F8FA]/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-[#1C1E21]">{row.student.fullName}</p>
                      <p className="text-xs font-mono-tabular text-[#65676B]">
                        {row.student.code} · {row.student.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65676B]">{row.student.department}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#1C1E21]">{row.totalTests}</td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#1C1E21]">
                      {row.totalTests > 0 ? `${row.bestPct}%` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#167C73]">
                      {row.totalTests > 0 ? `${row.avgAccuracy}%` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#65676B]">
                      {row.totalTests > 0 ? `${row.avgTimeSec}s` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#65676B]">
                      {row.totalTests > 0 ? row.totalSwitches : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.status === 'Strong'
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : row.status === 'Developing'
                            ? 'bg-[#FFFBEB] text-[#92400E]'
                            : row.status === 'Needs Focus'
                            ? 'bg-[#FEF2F2] text-[#991B1B]'
                            : 'bg-[#F0F2F5] text-[#65676B]'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedStudentId(row.student.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#167C73] hover:underline whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View History</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: ASSIGN TESTS */}
      {subTab === 'assign' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAssignSubmit}
            className="lg:col-span-5 rounded-2xl border border-[#CED0D4] bg-white p-5 sm:p-6 space-y-4 h-fit"
          >
            <h2 className="font-display font-bold text-lg text-[#1C1E21] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#167C73]" />
              <span>Assign New Test</span>
            </h2>

            <div>
              <label htmlFor="asgn-book" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                Subject / Book
              </label>
              <select
                id="asgn-book"
                value={selectedBook?.subjectId ?? ''}
                onChange={(e) => {
                  setSelBookId(e.target.value);
                  setSelChapter('ALL');
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                {books.map((b) => (
                  <option key={b.subjectId} value={b.subjectId}>
                    {b.title} ({b.totalQuestions} Qs)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="asgn-ch" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                Chapter
              </label>
              <select
                id="asgn-ch"
                value={selChapter}
                onChange={(e) => setSelChapter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              >
                <option value="ALL">All Chapters</option>
                {(selectedBook?.chapters ?? [])
                  .filter((c) => c.questionCount > 0)
                  .map((c) => (
                    <option key={c.chapterCode} value={c.chapterCode}>
                      Ch {c.chapterNo}: {cleanChapterTitle(c.chapterTitle, c.chapterCode)} ({c.questionCount} Qs)
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label htmlFor="asgn-title" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                Test Title (optional)
              </label>
              <input
                id="asgn-title"
                type="text"
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="e.g., Unit 1 Quiz"
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="asgn-count" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                  Questions
                </label>
                <select
                  id="asgn-count"
                  value={assignCount}
                  onChange={(e) => setAssignCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21]"
                >
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                  <option value={25}>25 Questions</option>
                  <option value={0}>All Available</option>
                </select>
              </div>
              <div>
                <label htmlFor="asgn-dur" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                  Duration (min)
                </label>
                <input
                  id="asgn-dur"
                  type="number"
                  min={5}
                  max={180}
                  value={assignDuration}
                  onChange={(e) => setAssignDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="asgn-mode" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                  Mode
                </label>
                <select
                  id="asgn-mode"
                  value={assignMode}
                  onChange={(e) => setAssignMode(e.target.value as TestMode)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21]"
                >
                  <option value="exam">Timed Mock Test</option>
                  <option value="practice">Practice Mode</option>
                </select>
              </div>
              <div>
                <label htmlFor="asgn-target" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                  Target Branch
                </label>
                <select
                  id="asgn-target"
                  value={assignTarget}
                  onChange={(e) => setAssignTarget(e.target.value as 'ALL' | 'CSE' | 'ECE' | 'MECH')}
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21]"
                >
                  <option value="ALL">All Students</option>
                  <option value="CSE">CSE Only</option>
                  <option value="ECE">ECE Only</option>
                  <option value="MECH">MECH Only</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="asgn-due" className="block text-xs font-semibold text-[#1C1E21] mb-1">
                Due Date (optional)
              </label>
              <input
                id="asgn-due"
                type="date"
                value={assignDue}
                onChange={(e) => setAssignDue(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21]"
              />
            </div>

            {assignNotice && (
              <p className="text-xs font-semibold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-2">
                {assignNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={!selectedBook}
              className="w-full py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              Assign Test to Students
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#1C1E21]">
              Active Assigned Tests ({assignedTests.length})
            </h2>
            {assignedTests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CED0D4] bg-[#F7F8FA] p-10 text-center text-sm text-[#65676B]">
                No tests assigned yet. Use the form on the left to assign a chapter or subject test.
              </div>
            ) : (
              assignedTests.map((t) => {
                const eligibleCount = students.filter(
                  (s) =>
                    t.targetDepartment === 'ALL' ||
                    s.department.toUpperCase().includes(t.targetDepartment)
                ).length;
                const completedSet = new Set(
                  allAttempts
                    .filter((a) => a.assignmentId === t.id && a.studentId)
                    .map((a) => a.studentId)
                );
                return (
                  <article
                    key={t.id}
                    className="rounded-2xl border border-[#CED0D4] bg-white p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#167C73] mb-0.5">
                        {t.targetDepartment === 'ALL' ? 'All Students' : t.targetDepartment} ·{' '}
                        {t.mode === 'exam' ? 'Timed Mock Test' : 'Practice Mode'}
                      </p>
                      <h3 className="font-display font-bold text-base text-[#1C1E21]">{t.title}</h3>
                      <p className="text-xs text-[#65676B] mt-1 tabular-nums">
                        {t.questionCount} Qs · {t.durationMinutes} min · Assigned by {t.assignedByName}
                        {t.dueDate ? ` · Due ${t.dueDate}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="px-2.5 py-1 rounded-full bg-[#F0F2F5] border border-[#CED0D4] text-xs font-semibold text-[#1C1E21] tabular-nums">
                        {completedSet.size}/{eligibleCount} Completed
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete assignment ${t.title}`}
                        onClick={() => onDeleteAssignment(t.id)}
                        className="p-2 rounded-lg border border-[#CED0D4] text-[#65676B] hover:border-[#DC2626] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* TAB 3: SUBMISSIONS & ISSUE QUEUE */}
      {subTab === 'activity' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#1C1E21]">
              Recent Student Submissions ({allAttempts.length})
            </h2>
            {allAttempts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CED0D4] bg-[#F7F8FA] p-8 text-center text-sm text-[#65676B]">
                Submissions will appear here automatically as students finish tests.
              </div>
            ) : (
              allAttempts.map((att) => (
                <article
                  key={att.id}
                  className="rounded-xl border border-[#CED0D4] bg-white p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#1C1E21]">
                      {att.studentName || 'Guest Student'}
                      {att.rollNumber ? (
                        <span className="ml-2 text-xs font-mono-tabular text-[#65676B]">
                          {att.rollNumber}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-[#65676B] mt-0.5 tabular-nums">
                      {att.examName} · Score {att.score}/{att.maxScore} · {att.accuracy}% accuracy ·{' '}
                      {formatTimer(att.durationSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectAttempt(att)}
                    className="px-3 py-1.5 rounded-lg border border-[#167C73] text-xs font-semibold text-[#167C73] hover:bg-[#167C73] hover:text-white transition-colors"
                  >
                    Review Answers
                  </button>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#1C1E21]">
              Reported Question Issues ({issueReports.length})
            </h2>
            {issueReports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CED0D4] bg-[#F7F8FA] p-8 text-center text-sm text-[#65676B]">
                No question issues reported yet.
              </div>
            ) : (
              issueReports.map((rep) => (
                <article
                  key={rep.id}
                  className="rounded-xl border border-[#CED0D4] bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1C1E21]">{rep.reason}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rep.status === 'Resolved'
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-[#FFFBEB] text-[#92400E]'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#65676B] line-clamp-2">{rep.questionSnippet}</p>
                  <p className="text-xs text-[#1C1E21]">{rep.details}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E4E6EB] text-[11px] text-[#65676B]">
                    <span>By {rep.reportedBy}</span>
                    <button
                      type="button"
                      onClick={() => onToggleIssueStatus(rep.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#167C73] hover:underline"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{rep.status === 'Resolved' ? 'Reopen' : 'Mark Resolved'}</span>
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* Student Attempt History Modal */}
      {selectedStudentRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0C1117]/65 flex items-center justify-center p-4"
          onClick={() => setSelectedStudentId(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#CED0D4] bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#F7F8FA] border-b border-[#E4E6EB] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#1C1E21]">
                  {selectedStudentRow.student.fullName}
                </h2>
                <p className="text-xs text-[#65676B]">
                  {selectedStudentRow.student.code} · {selectedStudentRow.student.department} ·{' '}
                  {selectedStudentRow.totalTests} test(s) completed
                </p>
              </div>
              <button
                type="button"
                aria-label="Close student history"
                onClick={() => setSelectedStudentId(null)}
                className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 overflow-y-auto">
              {selectedStudentRow.attempts.length === 0 ? (
                <p className="text-sm text-[#65676B] text-center py-8">
                  This student has not completed any tests yet.
                </p>
              ) : (
                selectedStudentRow.attempts.map((att) => (
                  <div
                    key={att.id}
                    className="rounded-xl border border-[#CED0D4] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#1C1E21]">{att.examName}</p>
                      <p className="text-xs text-[#65676B] mt-0.5 tabular-nums">
                        {att.score}/{att.maxScore} ({att.percentage}%) · {att.accuracy}% accuracy ·{' '}
                        {formatTimer(att.durationSeconds)} · {new Date(att.completedAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(null);
                        onInspectAttempt(att);
                      }}
                      className="text-xs font-semibold text-[#167C73] hover:underline"
                    >
                      Inspect Solutions
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
