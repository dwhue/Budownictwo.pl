import { useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  TrendingUp,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { Specialization, SpecRole } from '../types/salary';
import {
  formatPln,
  formatSignedPct,
  hexToRgba,
} from '../utils/formatters';
import {
  computeMultiYearRankings,
  type StabilityLabel,
} from '../utils/rankings';
import { EChartWrapper } from './EChartWrapper';

interface MultiYearRankingSectionProps {
  allSpecs: Specialization[];
  hideLowSample: boolean;
  selectedPrimaryCode: string;
  onSelectSpec: (code: string) => void;
}

type ViewMode = 'year' | 'summary';
type SummarySortKey = 'name' | 'avgRank' | 'minRank' | 'avgVsMarket' | 'sd';
type SortDir = 'asc' | 'desc';

/** Distinct, muted qualitative palette so execution lines never share the same blue hue. */
const BUMP_PALETTE: Record<string, string> = {
  WKO: '#3B82F6', // niebieski
  WE: '#F59E0B',  // bursztynowy
  WM: '#10B981',  // szmaragdowy
  WK: '#D9534F',  // stonowany koralowy
  WD: '#06B6D4',  // cyjan
  WS: '#84CC16',  // oliwkowy
  BH: '#14B8A6',  // turkusowy
  BT: '#64748B',  // stalowy
  BG: '#8B5CF6',  // stonowany fiolet
  PE: '#CA8A04',  // złocisty
  PKO: '#EA580C', // miedziany
  PD: '#D97706',  // terakota
  PM: '#A855F7',  // śliwkowy
  PK: '#6366F1',  // indygo
  PS: '#C084FC',  // lawendowy
};

function getShortSpecLabel(spec: Specialization): string {
  if (spec.role === 'Wykonawstwo') return `${spec.domain} wyk.`;
  if (spec.role === 'Projektowanie') return `${spec.domain} proj.`;
  return spec.domain;
}

const MAIN_SIX = ['WK', 'PK', 'WD', 'PD', 'WS', 'PS'];

function getRoleBadgeClasses(role: SpecRole): string {
  if (role === 'Wykonawstwo') {
    return 'border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#1D4ED8] dark:text-[#60A5FA]';
  }
  if (role === 'Projektowanie') {
    return 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#B45309] dark:text-[#FBBF24]';
  }
  return 'border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#6D28D9] dark:text-[#C4B5FD]';
}

function getStabilityBadgeClasses(label: StabilityLabel): string {
  if (label === 'Wysoka') {
    return 'border-[#10B981]/35 bg-[#10B981]/10 text-[#047857] dark:text-[#34D399]';
  }
  if (label === 'Średnia') {
    return 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#B45309] dark:text-[#FBBF24]';
  }
  if (label === 'Zmienna') {
    return 'border-[#EF4444]/35 bg-[#EF4444]/10 text-[#B91C1C] dark:text-[#F87171]';
  }
  return 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-[#18181B] dark:text-[#A1A1AA]';
}

function BidirectionalBar({
  valuePct,
  maxAbsPct = 25,
}: {
  valuePct: number | null;
  maxAbsPct?: number;
}) {
  if (valuePct === null) {
    return <span className="text-zinc-400">—</span>;
  }
  const clamped = Math.min(maxAbsPct, Math.abs(valuePct));
  const widthPct = (clamped / maxAbsPct) * 50; // half of bar from center 0%
  const isPositive = valuePct >= 0;

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      <div className="relative h-2 w-18 overflow-hidden rounded-sm bg-zinc-200/80 dark:bg-zinc-800">
        {/* center 0% marker */}
        <span className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-zinc-400/80 dark:bg-zinc-600" />
        {isPositive ? (
          <span
            className="absolute inset-y-0 left-1/2 bg-[#10B981]"
            style={{ width: `${widthPct}%` }}
          />
        ) : (
          <span
            className="absolute inset-y-0 right-1/2 bg-[#F59E0B] dark:bg-[#D97706]"
            style={{ width: `${widthPct}%` }}
          />
        )}
      </div>
      <span
        className={`w-13 text-right text-[11px] font-semibold tabular-nums ${
          valuePct > 0.05
            ? 'text-[#047857] dark:text-[#34D399]'
            : valuePct < -0.05
            ? 'text-[#B45309] dark:text-[#FBBF24]'
            : 'text-zinc-500 dark:text-[#A1A1AA]'
        }`}
      >
        {formatSignedPct(valuePct, 1)}
      </span>
    </div>
  );
}

export function MultiYearRankingSection({
  allSpecs,
  hideLowSample,
  selectedPrimaryCode,
  onSelectSpec,
}: MultiYearRankingSectionProps) {
  const { echartsTheme } = useTheme();

  const rankingData = useMemo(
    () => computeMultiYearRankings(allSpecs, hideLowSample),
    [allSpecs, hideLowSample]
  );

  const { years, byYear, summaries, maxRankAcrossYears } = rankingData;

  const [mode, setMode] = useState<ViewMode>('year');
  const [selectedYearKey, setSelectedYearKey] = useState<string>(
    () => years[years.length - 1]?.key ?? '2025'
  );
  const [summarySortKey, setSummarySortKey] = useState<SummarySortKey>('avgRank');
  const [summarySortDir, setSummarySortDir] = useState<SortDir>('asc');
  const [bumpExpanded, setBumpExpanded] = useState(true);

  // Default Bump Chart selection: TOP 8 by avgRank
  const topEightCodes = useMemo(
    () =>
      summaries
        .filter((s) => s.yearsCount > 0)
        .slice(0, 8)
        .map((s) => s.spec.code),
    [summaries]
  );
  const [bumpCodes, setBumpCodes] = useState<string[]>(() => topEightCodes);

  // Keep selectedYearKey valid if dataset changes dynamically
  useEffect(() => {
    if (years.length > 0 && !years.some((y) => y.key === selectedYearKey)) {
      setSelectedYearKey(years[years.length - 1].key);
    }
  }, [years, selectedYearKey]);

  const activeYearIdx = Math.max(
    0,
    years.findIndex((y) => y.key === selectedYearKey)
  );
  const activeSnapshot = byYear[years[activeYearIdx]?.key ?? ''];

  const handleStepYear = (delta: number) => {
    const nextIdx = activeYearIdx + delta;
    if (nextIdx >= 0 && nextIdx < years.length) {
      setSelectedYearKey(years[nextIdx].key);
    }
  };

  const handleSectionKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (mode !== 'year') return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'SELECT' ||
        target.tagName === 'TEXTAREA')
    ) {
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleStepYear(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleStepYear(1);
    }
  };

  const handleSummarySort = (key: SummarySortKey) => {
    if (key === summarySortKey) {
      setSummarySortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSummarySortKey(key);
      setSummarySortDir(key === 'avgVsMarket' ? 'desc' : 'asc');
    }
  };

  const sortedSummaries = useMemo(() => {
    const copy = [...summaries];
    copy.sort((a, b) => {
      const getVal = (s: typeof a): number | string | null => {
        switch (summarySortKey) {
          case 'name':
            return s.spec.name;
          case 'avgRank':
            return s.avgRank;
          case 'minRank':
            return s.minRank;
          case 'avgVsMarket':
            return s.avgVsMarketPct;
          case 'sd':
            return s.stabilitySd;
        }
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va === null && vb === null) return a.spec.code.localeCompare(b.spec.code, 'pl');
      if (va === null) return 1;
      if (vb === null) return -1;
      if (typeof va === 'string' && typeof vb === 'string') {
        const cmp = va.localeCompare(vb, 'pl');
        return summarySortDir === 'asc' ? cmp : -cmp;
      }
      const cmp = Number(va) - Number(vb);
      return summarySortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [summaries, summarySortKey, summarySortDir]);

  const maxAbsVsMarketYear = useMemo(() => {
    if (!activeSnapshot) return 20;
    const vals = activeSnapshot.rankedEntries
      .map((e) => Math.abs(e.vsMarketPct ?? 0))
      .filter((v) => v > 0);
    return Math.max(20, ...vals);
  }, [activeSnapshot]);

  const maxAbsVsMarketSummary = useMemo(() => {
    const vals = summaries
      .map((s) => Math.abs(s.avgVsMarketPct ?? 0))
      .filter((v) => v > 0);
    return Math.max(20, ...vals);
  }, [summaries]);

  // Visible Bump Chart specs respecting hideLowSample filter
  const availableCodesSet = useMemo(
    () => new Set(summaries.map((s) => s.spec.code)),
    [summaries]
  );

  const effectiveBumpSummaries = useMemo(() => {
    const selected = summaries.filter((s) => bumpCodes.includes(s.spec.code));
    return selected.length > 0 ? selected : summaries.slice(0, hideLowSample ? summaries.length : 0);
  }, [summaries, bumpCodes, hideLowSample]);

  const toggleBumpCode = (code: string) => {
    setBumpCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const applyBumpPreset = (preset: 'top8' | 'main6' | 'all' | 'clear') => {
    if (preset === 'top8') {
      setBumpCodes(topEightCodes);
    } else if (preset === 'main6') {
      setBumpCodes(MAIN_SIX.filter((c) => availableCodesSet.has(c)));
    } else if (preset === 'all') {
      setBumpCodes(summaries.map((s) => s.spec.code));
    } else {
      setBumpCodes([]);
    }
  };

  const bumpOption = useMemo<EChartsOption>(() => {
    const xLabels = years.map((y) => y.label);
    const series: EChartsOption['series'] = effectiveBumpSummaries.map((s) => {
      const color = BUMP_PALETTE[s.spec.code] ?? '#71717A';
      const shortLabel = getShortSpecLabel(s.spec);

      let lastValidIdx = -1;
      for (let i = years.length - 1; i >= 0; i--) {
        if ((s.ranksByYear[years[i].key] ?? null) !== null) {
          lastValidIdx = i;
          break;
        }
      }

      return {
        name: s.spec.code,
        type: 'line',
        smooth: 0.35,
        connectNulls: false,
        lineStyle: {
          color,
          width: 2.3,
        },
        itemStyle: { color },
        emphasis: {
          focus: 'series',
          lineStyle: { width: 3.4 },
        },
        blur: {
          lineStyle: { opacity: 0.16 },
          itemStyle: { opacity: 0.16 },
          label: { opacity: 0.16 },
        },
        data: years.map((y, idx) => {
          const rank = s.ranksByYear[y.key] ?? null;
          if (rank === null) return null;
          const isLastPoint = idx === lastValidIdx;
          return {
            value: rank,
            symbol: 'circle',
            symbolSize: y.isEstimated ? 8 : 7,
            itemStyle: y.isEstimated
              ? {
                  color: echartsTheme.cardBg,
                  borderColor: color,
                  borderWidth: 2.2,
                }
              : { color },
            label: isLastPoint
              ? {
                  show: true,
                  position: 'right',
                  distance: 8,
                  formatter: shortLabel,
                  color,
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: hexToRgba(echartsTheme.cardBg, 0.88),
                  padding: [1, 4],
                  borderRadius: 3,
                }
              : { show: false },
          };
        }),
      };
    });

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 300,
      legend: { show: false },
      grid: {
        top: 20,
        right: 132,
        bottom: 34,
        left: 42,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: echartsTheme.tooltipBg,
        borderColor: echartsTheme.tooltipBorder,
        borderWidth: 1,
        textStyle: {
          color: echartsTheme.tooltipText,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
        formatter: (params: unknown) => {
          const items = (Array.isArray(params) ? params : [params]) as Array<{
            dataIndex?: number;
            seriesName?: string;
            value?: number | { value: number } | null;
            color?: string;
          }>;
          if (!items.length) return '';
          const yIdx = items[0].dataIndex ?? 0;
          const yMeta = years[yIdx];
          if (!yMeta) return '';
          const snapshot = byYear[yMeta.key];

          const rows = items
            .map((item) => {
              const code = item.seriesName ?? '';
              const entry = snapshot?.rankedEntries.find((e) => e.spec.code === code);
              if (!entry || entry.rank === null || entry.value === null) return null;
              return {
                code,
                fullName: entry.spec.name,
                color: BUMP_PALETTE[code] ?? item.color ?? '#71717A',
                rank: entry.rank,
                value: entry.value,
                vsMarketPct: entry.vsMarketPct,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .sort((a, b) => a.rank - b.rank);

          const header = `<div style="font-weight:600;margin-bottom:6px;">
            Rok ${yMeta.longLabel}
            ${snapshot?.marketMean ? `<span style="font-weight:400;font-size:10.5px;color:${echartsTheme.tooltipSubText};"> · śr. rynku ${formatPln(snapshot.marketMean)}</span>` : ''}
          </div>`;

          if (!rows.length) {
            return header + `<div style="color:${echartsTheme.tooltipSubText};">Brak danych</div>`;
          }

          return (
            header +
            rows
              .map(
                (r) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:3px;">
                  <span style="display:flex;align-items:center;gap:6px;">
                    <span style="width:20px;font-weight:700;color:${echartsTheme.tooltipText};font-variant-numeric:tabular-nums;">#${r.rank}</span>
                    <span style="width:7px;height:7px;border-radius:999px;background:${r.color};display:inline-block;flex-shrink:0;"></span>
                    <span style="color:${echartsTheme.tooltipText};font-weight:500;">${r.fullName}</span>
                  </span>
                  <span style="font-variant-numeric:tabular-nums;white-space:nowrap;">
                    <span style="font-weight:600;">${formatPln(r.value)}</span>
                    <span style="font-size:10.5px;color:${(r.vsMarketPct ?? 0) >= 0 ? echartsTheme.positive : '#F59E0B'};margin-left:5px;">
                      (${formatSignedPct(r.vsMarketPct ?? 0, 1)})
                    </span>
                  </span>
                </div>`
              )
              .join('')
          );
        },
      },
      xAxis: {
        type: 'category',
        data: xLabels,
        boundaryGap: true,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontWeight: 500,
          margin: 10,
        },
      },
      yAxis: {
        type: 'value',
        inverse: true,
        min: 1,
        max: Math.max(2, maxRankAcrossYears),
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `#${v}`,
        },
      },
      series,
    };
  }, [years, byYear, effectiveBumpSummaries, maxRankAcrossYears, echartsTheme]);

  const renderSummarySortIcon = (key: SummarySortKey) => {
    if (summarySortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return summarySortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#3B82F6]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#3B82F6]" />
    );
  };

  return (
    <section
      id="section-d"
      tabIndex={0}
      onKeyDown={handleSectionKeyDown}
      className="space-y-5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:border-[#27272A] dark:bg-[#121215] dark:focus-visible:ring-zinc-600 sm:p-6"
    >
      {/* Header & View Mode Switch */}
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#27272A] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6]">
              Sekcja D
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Dynamiczny silnik rankingowy ({years[0]?.year ?? 2020}–{years[years.length - 1]?.year ?? 2025}+) · NETTO [zł]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-xl">
            Ranking wieloletni, Zmienność i Stabilność
          </h2>
        </div>

        <div
          className="inline-flex shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 dark:border-[#27272A] dark:bg-[#18181B]"
          role="group"
          aria-label="Tryb tabeli wieloletniej"
        >
          <button
            type="button"
            onClick={() => setMode('year')}
            className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'year'
                ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm dark:bg-[#121215] dark:text-[#F4F4F5]'
                : 'text-zinc-500 hover:text-[#0F172A] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" />
            Przewijaj rok po roku
          </button>
          <button
            type="button"
            onClick={() => setMode('summary')}
            className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'summary'
                ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm dark:bg-[#121215] dark:text-[#F4F4F5]'
                : 'text-zinc-500 hover:text-[#0F172A] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Podsumowanie wieloletnie (Stabilność)
          </button>
        </div>
      </div>

      {/* Mode 1: Year-by-year timeline */}
      {mode === 'year' && activeSnapshot && (
        <div className="space-y-4">
          {/* Interactive timeline controls */}
          <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#27272A] dark:bg-[#18181B] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepYear(-1)}
                disabled={activeYearIdx <= 0}
                aria-label="Poprzedni rok"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272A] dark:bg-[#121215] dark:text-[#F4F4F5] dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {years.map((y) => {
                const isActive = y.key === activeSnapshot.yearMeta.key;
                return (
                  <button
                    key={y.key}
                    type="button"
                    onClick={() => setSelectedYearKey(y.key)}
                    className={`h-8 rounded-md px-3 text-xs font-semibold tabular-nums transition-colors ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-[#3B82F6]'
                        : 'border border-[#E2E8F0] bg-[#FFFFFF] text-zinc-600 hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA] dark:hover:border-zinc-600 dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {y.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleStepYear(1)}
                disabled={activeYearIdx >= years.length - 1}
                aria-label="Następny rok"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272A] dark:bg-[#121215] dark:text-[#F4F4F5] dark:hover:bg-zinc-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="ml-1 hidden text-[10.5px] text-zinc-400 xl:inline">
                (klawisze ← / →)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600 tabular-nums dark:text-[#A1A1AA]">
              <span>
                <strong className="text-[#0F172A] dark:text-[#F4F4F5]">
                  {activeSnapshot.activeCount}
                </strong>{' '}
                specjalizacji z danymi
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span>
                Średnia rynku:{' '}
                <strong className="text-[#0F172A] dark:text-[#F4F4F5]">
                  {activeSnapshot.marketMean !== null
                    ? formatPln(activeSnapshot.marketMean)
                    : '—'}
                </strong>
              </span>
              {activeSnapshot.yearMeta.isEstimated && (
                <>
                  <span className="text-zinc-300 dark:text-zinc-700">·</span>
                  <span className="rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                    * dane szacowane
                  </span>
                </>
              )}
              {hideLowSample && (
                <>
                  <span className="text-zinc-300 dark:text-zinc-700">·</span>
                  <span className="text-[11px] text-[#3B82F6]">filtr n ≥ 200</span>
                </>
              )}
            </div>
          </div>

          {/* Year-by-year table */}
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#27272A]">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                  <th className="w-16 px-3.5 py-2.5 text-center">#</th>
                  <th className="w-24 px-3 py-2.5 text-center">Ruch</th>
                  <th className="px-3 py-2.5">Specjalizacja</th>
                  <th className="px-3 py-2.5">Rola</th>
                  <th className="px-3 py-2.5 text-right">Średnia netto</th>
                  <th className="px-3 py-2.5 text-right">Zmiana r/r</th>
                  <th className="px-3.5 py-2.5 text-right">% vs rynek</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                {activeSnapshot.rankedEntries.map((entry) => {
                  const isSelected = entry.spec.code === selectedPrimaryCode;
                  const isPodium = entry.rank !== null && entry.rank <= 3;

                  return (
                    <tr
                      key={entry.spec.code}
                      onClick={() => onSelectSpec(entry.spec.code)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSpec(entry.spec.code);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#3B82F6]/[0.07] hover:bg-[#3B82F6]/[0.11] dark:bg-[#3B82F6]/[0.12]'
                          : 'bg-[#FFFFFF] hover:bg-[#F8FAFC] dark:bg-[#121215] dark:hover:bg-[#18181B]'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 text-center tabular-nums">
                        <span
                          className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs font-bold ${
                            isPodium
                              ? 'bg-zinc-900 text-white dark:bg-[#18181B] dark:border dark:border-zinc-700 dark:text-[#F4F4F5]'
                              : 'text-zinc-600 dark:text-[#A1A1AA]'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-center tabular-nums">
                        {entry.isNewInYear ? (
                          <span className="inline-flex rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                            nowy
                          </span>
                        ) : entry.rankDelta !== null && entry.rankDelta > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#059669] dark:text-[#34D399]">
                            ↑ +{entry.rankDelta}
                          </span>
                        ) : entry.rankDelta !== null && entry.rankDelta < 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#DC2626] dark:text-[#F87171]">
                            ↓ {entry.rankDelta}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex w-10 shrink-0 items-center justify-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-bold text-[#0F172A] dark:bg-[#18181B] dark:text-[#F4F4F5]">
                            {entry.spec.code}
                          </span>
                          <span className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                            {entry.spec.name}
                          </span>
                          {entry.spec.low_sample && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1 py-0.5 text-[9.5px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              &lt;200
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${getRoleBadgeClasses(
                            entry.spec.role
                          )}`}
                        >
                          {entry.spec.role}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                        {entry.value !== null ? formatPln(entry.value) : '—'}
                      </td>

                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {entry.yoyPct !== null ? (
                          <span
                            className={`font-semibold ${
                              entry.yoyPct > 0
                                ? 'text-[#047857] dark:text-[#34D399]'
                                : entry.yoyPct < 0
                                ? 'text-[#B91C1C] dark:text-[#F87171]'
                                : 'text-zinc-500'
                            }`}
                          >
                            {formatSignedPct(entry.yoyPct, 1)}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>

                      <td className="px-3.5 py-2.5 text-right">
                        <BidirectionalBar
                          valuePct={entry.vsMarketPct}
                          maxAbsPct={maxAbsVsMarketYear}
                        />
                      </td>
                    </tr>
                  );
                })}

                {activeSnapshot.missingEntries.map((entry) => (
                  <tr
                    key={entry.spec.code}
                    className="bg-zinc-50/70 opacity-60 dark:bg-[#09090B]/50"
                  >
                    <td className="px-3.5 py-2 text-center text-zinc-400">—</td>
                    <td className="px-3 py-2 text-center text-zinc-400">—</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex w-10 shrink-0 items-center justify-center rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-500 dark:bg-[#18181B] dark:text-zinc-400">
                          {entry.spec.code}
                        </span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {entry.spec.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-[11px] text-zinc-400">{entry.spec.role}</span>
                    </td>
                    <td
                      colSpan={3}
                      className="px-3.5 py-2 text-right text-[11px] italic text-zinc-500 dark:text-zinc-400"
                    >
                      brak danych w tym roku
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mode 2: Multi-year stability summary */}
      {mode === 'summary' && (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#27272A]">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                <th className="px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSummarySort('name')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Specjalizacja {renderSummarySortIcon('name')}
                  </button>
                </th>
                <th className="px-2.5 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSummarySort('avgRank')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Śr. miejsce {renderSummarySortIcon('avgRank')}
                  </button>
                </th>
                <th className="px-2.5 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => handleSummarySort('minRank')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Min–Max {renderSummarySortIcon('minRank')}
                  </button>
                </th>
                {years.map((y) => (
                  <th key={y.key} className="w-12 px-1.5 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedYearKey(y.key);
                        setMode('year');
                      }}
                      title={`Pokaż ranking dla roku ${y.longLabel}`}
                      className="rounded px-1 py-0.5 tabular-nums transition-colors hover:bg-zinc-200 hover:text-[#0F172A] dark:hover:bg-zinc-800 dark:hover:text-[#F4F4F5]"
                    >
                      {y.label}
                    </button>
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSummarySort('avgVsMarket')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Śr. % vs rynek {renderSummarySortIcon('avgVsMarket')}
                  </button>
                </th>
                <th className="px-3.5 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSummarySort('sd')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Stabilność (SD) {renderSummarySortIcon('sd')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
              {sortedSummaries.map((s) => {
                const isSelected = s.spec.code === selectedPrimaryCode;
                return (
                  <tr
                    key={s.spec.code}
                    onClick={() => onSelectSpec(s.spec.code)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSpec(s.spec.code);
                      }
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#3B82F6]/[0.07] hover:bg-[#3B82F6]/[0.11] dark:bg-[#3B82F6]/[0.12]'
                        : 'bg-[#FFFFFF] hover:bg-[#F8FAFC] dark:bg-[#121215] dark:hover:bg-[#18181B]'
                    }`}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex w-10 shrink-0 items-center justify-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-bold text-[#0F172A] dark:bg-[#18181B] dark:text-[#F4F4F5]">
                          {s.spec.code}
                        </span>
                        <span className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                          {s.spec.domain}
                        </span>
                        {s.spec.low_sample && (
                          <span className="rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1 py-0.5 text-[9.5px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                            &lt;200
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-2.5 text-right tabular-nums">
                      {s.avgRank !== null ? (
                        <div>
                          <span className="font-bold text-[#0F172A] dark:text-[#F4F4F5]">
                            {s.avgRank.toFixed(1).replace('.', ',')}
                          </span>
                          <span className="ml-1 text-[10px] text-zinc-400">
                            ({s.yearsCount}l.)
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>

                    <td className="px-2.5 py-2.5 text-center text-[11px] font-medium text-zinc-600 tabular-nums dark:text-[#A1A1AA]">
                      {s.minRank !== null && s.maxRank !== null
                        ? `#${s.minRank}–#${s.maxRank}`
                        : '—'}
                    </td>

                    {years.map((y) => {
                      const r = s.ranksByYear[y.key];
                      const isPodium = r !== null && r <= 3;
                      return (
                        <td key={y.key} className="px-1.5 py-2.5 text-center tabular-nums">
                          {r !== null ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedYearKey(y.key);
                                setMode('year');
                              }}
                              title={`${s.spec.code} w ${y.longLabel}: #${r}`}
                              className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded-md text-[11px] font-semibold transition-colors ${
                                isPodium
                                  ? 'bg-[#10B981]/15 text-[#047857] hover:bg-[#10B981]/25 dark:text-[#34D399]'
                                  : 'text-zinc-600 hover:bg-zinc-200 dark:text-[#A1A1AA] dark:hover:bg-zinc-800'
                              }`}
                            >
                              #{r}
                            </button>
                          ) : (
                            <span className="text-zinc-300 dark:text-zinc-700">—</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="px-3 py-2.5 text-right">
                      <BidirectionalBar
                        valuePct={s.avgVsMarketPct}
                        maxAbsPct={maxAbsVsMarketSummary}
                      />
                    </td>

                    <td className="px-3.5 py-2.5 text-right tabular-nums">
                      <div className="inline-flex items-center justify-end gap-2">
                        {s.stabilitySd !== null && (
                          <span className="text-[11px] font-medium text-zinc-600 dark:text-[#A1A1AA]">
                            {s.stabilitySd.toFixed(1).replace('.', ',')} p.p.
                          </span>
                        )}
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${getStabilityBadgeClasses(
                            s.stabilityLabel
                          )}`}
                        >
                          {s.stabilityLabel}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Bump Chart sub-panel */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/50 dark:border-[#27272A] dark:bg-[#09090B]/50">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3 dark:border-[#27272A]">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              Wyścig miejsc w rankingu (Bump Chart)
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-[#A1A1AA]">
              Oś Y odwrócona (#1 u góry) · pełne punkty = raportowane, puste kółka = szacowane ({years.filter((y) => y.isEstimated).map((y) => y.label).join(', ')}).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBumpExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            {bumpExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Zwiń
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Rozwiń
              </>
            )}
          </button>
        </div>

        {bumpExpanded && (
          <div className="space-y-3 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {summaries.map((s) => {
                  const isActive = bumpCodes.includes(s.spec.code);
                  const color = BUMP_PALETTE[s.spec.code] ?? '#71717A';
                  const isBg = s.spec.code === 'BG';
                  return (
                    <button
                      key={s.spec.code}
                      type="button"
                      onClick={() => toggleBumpCode(s.spec.code)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        isBg ? 'border-dashed' : ''
                      } ${
                        isActive
                          ? 'text-[#0F172A] dark:text-[#F4F4F5]'
                          : 'border-[#E2E8F0] bg-[#FFFFFF] text-zinc-500 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA]'
                      }`}
                      style={
                        isActive
                          ? {
                              borderColor: hexToRgba(color, echartsTheme.isDark ? 0.65 : 0.55),
                              backgroundColor: hexToRgba(color, echartsTheme.isDark ? 0.16 : 0.1),
                            }
                          : undefined
                      }
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: color, opacity: isActive ? 1 : 0.6 }}
                      />
                      <span>
                        {s.spec.code} · {getShortSpecLabel(s.spec)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => applyBumpPreset('top8')}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[10.5px] font-medium text-zinc-600 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA]"
                >
                  TOP 8
                </button>
                <button
                  type="button"
                  onClick={() => applyBumpPreset('main6')}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[10.5px] font-medium text-zinc-600 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA]"
                >
                  6 głównych
                </button>
                <button
                  type="button"
                  onClick={() => applyBumpPreset('all')}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[10.5px] font-medium text-zinc-600 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA]"
                >
                  Wszystkie
                </button>
                <button
                  type="button"
                  onClick={() => applyBumpPreset('clear')}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[10.5px] font-medium text-zinc-500 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA]"
                >
                  Wyczyść
                </button>
              </div>
            </div>

            {effectiveBumpSummaries.length > 0 ? (
              <EChartWrapper option={bumpOption} height={350} />
            ) : (
              <div className="flex h-[260px] items-center justify-center text-xs text-zinc-500 dark:text-[#A1A1AA]">
                Wybierz co najmniej jedną specjalizację, aby wyświetlić Bump Chart.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
