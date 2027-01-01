import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { ThemeProvider } from './context/ThemeContext';
import { useSalaryData } from './hooks/useSalaryData';
import type { TabId } from './types/salary';
import { FactorsView } from './views/FactorsView';
import { MacroBenchmarkView } from './views/MacroBenchmarkView';
import { MethodologyView } from './views/MethodologyView';
import { SpecializationsView } from './views/SpecializationsView';

function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>('specializations');
  const { salaries, distributions, loading, error } = useSalaryData();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors duration-200 dark:bg-[#09090B] dark:text-[#F4F4F5]">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {loading && (
          <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-sm text-zinc-500 dark:text-[#A1A1AA]">
            <Loader2 className="h-6 w-6 animate-spin text-[#3B82F6]" />
            <span>Wczytywanie danych źródłowych...</span>
          </div>
        )}

        {error && !loading && (
          <div className="mx-auto mt-12 max-w-lg rounded-lg border border-[#EF4444]/30 bg-[#FEF2F2] p-6 text-center dark:bg-[#7F1D1D]/20">
            <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626] dark:text-[#F87171]" />
            <h2 className="mt-3 text-base font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
              Błąd ładowania danych
            </h2>
            <p className="mt-1 text-xs text-[#B91C1C] dark:text-[#FECACA]">{error}</p>
          </div>
        )}

        {!loading && !error && salaries && distributions && (
          <>
            {activeTab === 'specializations' && (
              <SpecializationsView salaries={salaries} distributions={distributions} />
            )}
            {activeTab === 'factors' && <FactorsView salaries={salaries} />}
            {activeTab === 'macro' && <MacroBenchmarkView salaries={salaries} />}
            {activeTab === 'methodology' && (
              <MethodologyView salaries={salaries} distributions={distributions} />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF]/70 py-4 text-xs text-zinc-500 dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#A1A1AA]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="tabular-nums">
            Wersja danych:{' '}
            <strong className="text-[#0F172A] dark:text-[#F4F4F5]">
              {salaries?.metadata.version ?? '2026-03-audited'}
            </strong>{' '}
            · Widok 1–2: NETTO [zł] · Widok 3: BRUTTO [zł] (nie łączyć 1:1).
          </div>
          <div>
            Builder Science 2022–03/2026 · PIIB 2023/2026 · GUS &amp; ELA
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
