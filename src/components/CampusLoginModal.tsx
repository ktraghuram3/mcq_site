import { useMemo, useState, type FormEvent } from 'react';
import { Eye, EyeOff, GraduationCap, KeyRound, ShieldCheck, X } from 'lucide-react';
import type { CampusUserAccount } from '../types/portal';
import {
  BUILTIN_CAMPUS_FACULTY,
  BUILTIN_CAMPUS_STUDENTS,
  DEFAULT_DEMO_PASSWORD,
  authenticateCampusLogin,
  getCampusAccounts,
} from '../utils/campusAuth';

interface CampusLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (account: CampusUserAccount) => void;
  activeUser: CampusUserAccount | null;
}

export function CampusLoginModal({
  open,
  onClose,
  onSignedIn,
  activeUser,
}: CampusLoginModalProps) {
  const [roleTab, setRoleTab] = useState<'students' | 'faculty'>('students');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allAccounts = useMemo(() => getCampusAccounts(), []);
  const students = useMemo(
    () =>
      allAccounts.filter((a) => a.role === 'Student').length > 0
        ? allAccounts.filter((a) => a.role === 'Student')
        : BUILTIN_CAMPUS_STUDENTS,
    [allAccounts]
  );
  const faculty = useMemo(
    () =>
      allAccounts.filter((a) => a.role !== 'Student').length > 0
        ? allAccounts.filter((a) => a.role !== 'Student')
        : BUILTIN_CAMPUS_FACULTY,
    [allAccounts]
  );

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = authenticateCampusLogin(identifier, password);
    if (!res.account) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    setError(null);
    setIdentifier('');
    setPassword('');
    onSignedIn(res.account);
    onClose();
  };

  const quickList = roleTab === 'students' ? students : faculty;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="campus-login-title"
      className="fixed inset-0 z-50 bg-[#0C1117]/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-[#CED0D4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E4E6EB] bg-[#F7F8FA]">
          <div>
            <h2
              id="campus-login-title"
              className="font-display font-bold text-lg text-[#1C1E21]"
            >
              {activeUser ? 'Switch Campus Account' : 'Sign In — ClassTurn Campus'}
            </h2>
            <p className="text-xs text-[#65676B] mt-0.5">
              Use the same Student, Faculty &amp; Leadership accounts as ClassTurn ERP.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sign in dialog"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B] hover:text-[#1C1E21]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Split Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#E4E6EB] overflow-y-auto">
          {/* Manual Credential Login */}
          <div className="md:col-span-5 p-5 sm:p-6 bg-[#F7F8FA]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#167C73] mb-4">
              <KeyRound className="w-4 h-4" />
              <span>Account Sign In</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="mcq-login-id"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1"
                >
                  Email, Roll No, or Staff Code
                </label>
                <input
                  id="mcq-login-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g., 24CSE001 or faculty1@svpei.edu"
                  className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73] focus:ring-2 focus:ring-[#167C73]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="mcq-login-pass"
                  className="block text-xs font-semibold text-[#1C1E21] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="mcq-login-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder={`Demo: ${DEFAULT_DEMO_PASSWORD}`}
                    className="w-full pl-3 pr-10 py-2 rounded-lg border border-[#CED0D4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73] focus:ring-2 focus:ring-[#167C73]/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#65676B] hover:text-[#1C1E21]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#167C73] hover:bg-[#0F5C54] text-white text-xs font-semibold transition-colors"
              >
                Sign In
              </button>

              <p className="text-[11px] text-[#65676B] leading-relaxed">
                Demo password for all ERP accounts is{' '}
                <code className="px-1 py-0.5 rounded bg-white border border-[#CED0D4] font-mono-tabular text-[#1C1E21]">
                  {DEFAULT_DEMO_PASSWORD}
                </code>
                . Students may also enter their Roll No as password.
              </p>
            </form>
          </div>

          {/* 1-Click ERP Demo Account Directory */}
          <div className="md:col-span-7 p-5 sm:p-6 bg-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-lg bg-[#F0F2F5] border border-[#E4E6EB]">
                <button
                  type="button"
                  onClick={() => setRoleTab('students')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    roleTab === 'students'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Students ({students.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleTab('faculty')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    roleTab === 'faculty'
                      ? 'bg-[#167C73] text-white'
                      : 'text-[#65676B] hover:text-[#1C1E21]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Faculty &amp; Admin ({faculty.length})</span>
                </button>
              </div>
              <span className="text-[11px] font-medium text-[#65676B]">One-click demo login</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {quickList.map((acc) => {
                const isCurrent = activeUser?.email === acc.email;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onSignedIn(acc);
                      onClose();
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors flex flex-col gap-1 ${
                      isCurrent
                        ? 'border-[#167C73] bg-[#F0F2F5]'
                        : 'border-[#CED0D4] bg-white hover:border-[#167C73] hover:bg-[#F7F8FA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[#1C1E21] truncate">
                        {acc.fullName}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F0F2F5] border border-[#E4E6EB] text-[#167C73] shrink-0">
                        {acc.role}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-[#65676B] truncate">
                      {acc.code} · {acc.email}
                    </span>
                    <span className="text-[11px] text-[#65676B] truncate">
                      {acc.department}
                      {acc.semester ? ` · Sem ${acc.semester}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
