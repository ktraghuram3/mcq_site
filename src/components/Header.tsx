import { useState } from 'react';
import { ArrowLeft, LogIn, LogOut, Menu, Moon, Sun, UserCircle2, X } from 'lucide-react';
import type { CampusUserAccount, PortalTab } from '../types/portal';
import { isFacultyRole } from '../utils/campusAuth';

interface HeaderProps {
  activeTab: PortalTab;
  activeUser: CampusUserAccount | null;
  onNavigate: (tab: PortalTab) => void;
  onQuickMock: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
  isTestActive: boolean;
  hasQuestions: boolean;
  darkMode: boolean;
  onToggleTheme: () => void;
}

export function Header({
  activeTab,
  activeUser,
  onNavigate,
  onQuickMock,
  onOpenLogin,
  onSignOut,
  isTestActive,
  hasQuestions,
  darkMode,
  onToggleTheme,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const showFacultyTab = isFacultyRole(activeUser?.role);
  const navItems: Array<{ id: PortalTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'catalog', label: 'Question Bank' },
    { id: 'progress', label: 'My Progress' },
    ...(showFacultyTab ? [{ id: 'faculty' as const, label: 'Faculty Monitor' }] : []),
  ];

  const handleNav = (tab: PortalTab) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onNavigate(tab);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E4E6EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CED0D4] text-xs font-semibold text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] transition-colors whitespace-nowrap shrink-0"
            title="Back to ClassTurn"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>ClassTurn</span>
          </a>

          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] rounded-lg"
            aria-label="ClassTurn MCQ Home"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-[#167C73] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0"
            >
              C
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-[#167C73]">
              ClassTurn MCQ
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isCurrent =
              activeTab === item.id ||
              (item.id === 'catalog' && (activeTab === 'test' || activeTab === 'results'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73] rounded ${
                  isCurrent
                    ? 'text-[#167C73] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:bg-[#167C73]'
                    : 'text-[#65676B] hover:text-[#1C1E21]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#CED0D4] text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] transition-colors shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Campus Account / Sign In */}
          {activeUser ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
              >
                <UserCircle2 className="w-4 h-4 text-[#167C73] shrink-0" />
                <span className="max-w-[140px] truncate">{activeUser.fullName}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F0F2F5] text-[#167C73]">
                  {activeUser.role}
                </span>
              </button>
              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#CED0D4] bg-white shadow-xl p-2 z-40">
                  <div className="px-3 py-2 border-b border-[#E4E6EB] mb-1">
                    <p className="font-semibold text-xs text-[#1C1E21]">{activeUser.fullName}</p>
                    <p className="text-[11px] font-mono-tabular text-[#65676B] truncate">
                      {activeUser.code} · {activeUser.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenLogin();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#1C1E21] hover:bg-[#F0F2F5]"
                  >
                    Switch Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CED0D4] bg-white hover:border-[#167C73] hover:text-[#167C73] text-xs font-semibold text-[#1C1E21] transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            disabled={!isTestActive && !hasQuestions}
            onClick={onQuickMock}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#167C73]"
          >
            {isTestActive ? 'Resume Test' : 'Quick Mock Test'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#CED0D4] text-[#1C1E21] hover:bg-[#F0F2F5]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E4E6EB] bg-white px-4 py-3 space-y-1">
          <a
            href="/"
            className="flex items-center gap-2 w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#167C73] hover:bg-[#F0F2F5]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to ClassTurn</span>
          </a>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-[#F0F2F5] text-[#167C73] font-semibold'
                  : 'text-[#1C1E21] hover:bg-[#F0F2F5]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            {activeUser ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F7F8FA] border border-[#CED0D4] text-xs">
                <span className="font-semibold text-[#1C1E21] truncate">
                  {activeUser.fullName} ({activeUser.role})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                  className="font-semibold text-[#B91C1C] ml-2"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-[#1C1E21] border border-[#CED0D4] rounded-lg"
              >
                Sign In (ERP Account)
              </button>
            )}
            <button
              type="button"
              disabled={!isTestActive && !hasQuestions}
              onClick={() => {
                setMobileMenuOpen(false);
                onQuickMock();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#167C73] hover:bg-[#0F5C54] disabled:opacity-50 rounded-lg transition-colors"
            >
              {isTestActive ? 'Resume Test' : 'Quick Mock Test'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
