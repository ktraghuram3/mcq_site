import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PortalTab } from '../types/portal';

interface HeaderProps {
  activeTab: PortalTab;
  onNavigate: (tab: PortalTab) => void;
  onQuickMock: () => void;
  isTestActive: boolean;
}

const NAV_ITEMS: Array<{ id: PortalTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'catalog', label: 'Exam Catalog' },
  { id: 'progress', label: 'My Progress' },
  { id: 'erp', label: 'Faculty & ERP' },
];

export function Header({ activeTab, onNavigate, onQuickMock, isTestActive }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (tab: PortalTab) => {
    setMobileMenuOpen(false);
    onNavigate(tab);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8EA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark matching ClassTurn */}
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

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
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
                    : 'text-[#5A6570] hover:text-[#1C1E21]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA button + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuickMock}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#167C73] hover:bg-[#0F625A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#167C73]"
          >
            {isTestActive ? 'Resume Test' : 'Quick Mock Test'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E2E8EA] text-[#1C1E21] hover:bg-[#F8FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#167C73]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E2E8EA] bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-[#EEF7F6] text-[#167C73] font-semibold'
                    : 'text-[#1C1E21] hover:bg-[#F8FAFB]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onQuickMock();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#167C73] hover:bg-[#0F625A] rounded-lg transition-colors"
            >
              {isTestActive ? 'Resume Test' : 'Quick Mock Test'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
