import { Moon, Sun, BarChart3 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { TabId } from '../types/salary';

interface NavbarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const TABS: Array<{ id: TabId; label: string; shortLabel: string }> = [
  { id: 'specializations', label: '1. Specjalizacje & Krzywa', shortLabel: '1. Specjalizacje' },
  { id: 'factors', label: '2. Czynniki', shortLabel: '2. Czynniki' },
  { id: 'macro', label: '3. GUS & ELA', shortLabel: '3. GUS & ELA' },
  { id: 'methodology', label: '4. Metodologia', shortLabel: '4. Metodologia' },
];

export function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-md transition-colors dark:border-[#27272A] dark:bg-[#09090B]/95">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:px-6 md:h-14 md:flex-row md:items-center md:justify-between md:gap-4 md:py-0">
        {/* Left: Logo + mobile theme toggle */}
        <div className="flex items-center justify-between gap-3 md:shrink-0">
          <button
            type="button"
            onClick={() => onTabChange('specializations')}
            className="flex items-center gap-2.5 rounded-md text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-300 bg-zinc-900 text-white dark:border-zinc-700 dark:bg-[#18181B] dark:text-[#F4F4F5]">
              <BarChart3 className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <div className="leading-tight">
              <div className="text-[13px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
                Budownictwo PL
              </div>
              <div className="text-[10.5px] font-medium text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
                2020–2025 · Audyt
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-transparent text-zinc-700 transition-colors hover:bg-zinc-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#18181B] md:hidden"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Center: 4 tabs in one compact line */}
        <nav
          aria-label="Główna nawigacja"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 md:justify-center md:overflow-visible md:pb-0"
        >
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-600 ${
                  isActive
                    ? 'bg-zinc-900/[0.06] text-[#0F172A] dark:bg-[#18181B] dark:text-[#F4F4F5]'
                    : 'text-zinc-500 hover:bg-zinc-900/[0.03] hover:text-[#0F172A] dark:text-[#A1A1AA] dark:hover:bg-[#18181B]/60 dark:hover:text-[#F4F4F5]'
                }`}
              >
                <span className="hidden lg:inline">{tab.label}</span>
                <span className="lg:hidden">{tab.shortLabel}</span>
                {isActive && (
                  <span className="absolute inset-x-2 -bottom-[1px] h-[2px] rounded-sm bg-[#3B82F6] md:-bottom-[12px]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: discreet neutral icon theme button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
          title={theme === 'dark' ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-300 bg-transparent text-zinc-700 transition-colors hover:bg-zinc-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#18181B] md:inline-flex"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
