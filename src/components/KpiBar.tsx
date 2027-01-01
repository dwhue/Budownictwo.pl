import { AlertTriangle, Award, Filter, ShieldCheck, Users, Wallet } from 'lucide-react';
import type { Overall2025Net, Specialization } from '../types/salary';
import { formatInt, formatPct, formatPln } from '../utils/formatters';

interface KpiBarProps {
  overall: Overall2025Net;
  allSpecs: Specialization[];
  visibleSpecs: Specialization[];
  hideLowSample: boolean;
  onToggleHideLowSample: () => void;
}

export function KpiBar({
  overall,
  allSpecs,
  visibleSpecs,
  hideLowSample,
  onToggleHideLowSample,
}: KpiBarProps) {
  const leader = [...visibleSpecs]
    .filter((s) => s.series_all_mean['2025'] !== null)
    .sort((a, b) => (b.series_all_mean['2025'] ?? 0) - (a.series_all_mean['2025'] ?? 0))[0];

  const piibSharePct = (overall.licensed_piib.n / overall.all_engineers.n) * 100;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
              NETTO [zł / mies.]
            </span>
            <span className="text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
              Builder 03/2026 &amp; PIIB 2026 · UoP + B2B
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-[26px]">
            Specjalizacje &amp; Krzywa wynagrodzeń
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-[#A1A1AA]">
            Rozkład zarobków netto, kalkulator percentyla, trajektorie stażu i ranking 2020–2025.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hideLowSample}
          onClick={onToggleHideLowSample}
          className={`inline-flex shrink-0 items-center gap-3 self-start rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:self-auto ${
            hideLowSample
              ? 'border-[#3B82F6]/50 bg-[#3B82F6]/10 text-[#1D4ED8] dark:border-[#3B82F6]/50 dark:bg-[#3B82F6]/12 dark:text-[#93C5FD]'
              : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#121215] dark:text-[#F4F4F5] dark:hover:bg-[#18181B]'
          }`}
        >
          <Filter className="h-3.5 w-3.5 shrink-0" />
          <div className="leading-tight">
            <div className="font-semibold">Ukryj małe próby (n &lt; 200)</div>
            <div className="text-[11px] opacity-80 tabular-nums">
              Widoczne: {visibleSpecs.length} z {allSpecs.length} specjalizacji
            </div>
          </div>
          <span
            className={`relative ml-1 inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
              hideLowSample ? 'bg-[#3B82F6]' : 'bg-zinc-300 dark:bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                hideLowSample ? 'translate-x-[17px]' : 'translate-x-[2px]'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#121215]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Próba ogółem (2025)
            </span>
            <Users className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
            n = {formatInt(overall.all_engineers.n)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            Builder 03/2026 · UoP + B2B
          </div>
        </div>

        {/* KPI 2 */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#121215]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Śr. ogół 2025 (NETTO)
            </span>
            <Wallet className="h-4 w-4 text-[#3B82F6]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
            {formatPln(overall.all_engineers.mean)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            K: {formatPln(overall.all_engineers.women_mean)} · M:{' '}
            {formatPln(overall.all_engineers.men_mean)}
          </div>
        </div>

        {/* KPI 3 */}
        <div className="rounded-lg border border-[#10B981]/35 bg-[#FFFFFF] p-4 dark:border-[#10B981]/30 dark:bg-[#121215]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#047857] dark:text-[#34D399]">
              Śr. uprawnieni PIIB 2025
            </span>
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-[#059669] tabular-nums dark:text-[#10B981]">
            {formatPln(overall.licensed_piib.mean)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            n = {formatInt(overall.licensed_piib.n)} · {formatPct(piibSharePct, 1)} próby
          </div>
        </div>

        {/* KPI 4 */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#121215]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Lider 2025 (NETTO)
            </span>
            <Award className="h-4 w-4 text-[#F59E0B]" />
          </div>
          {leader ? (
            <>
              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                  {formatPln(leader.series_all_mean['2025'] ?? 0)}
                </span>
                <span className="text-xs font-semibold text-[#3B82F6] dark:text-[#60A5FA]">
                  {leader.code}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
                {leader.low_sample ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                    <AlertTriangle className="h-3 w-3" />
                    n = {leader.n_2025} &lt; 200
                  </span>
                ) : (
                  <span>
                    n = {formatInt(leader.n_2025 ?? 0)} · wśród prób n ≥ 200
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-zinc-500">Brak danych</div>
          )}
        </div>
      </div>
    </section>
  );
}
