import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Info,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  SERIES_YEARS,
  SERIES_YEAR_LABELS,
  type Specialization,
  type SpecRole,
} from '../types/salary';
import {
  formatInt,
  formatPct,
  formatPln,
  formatSignedPct,
  hexToRgba,
} from '../utils/formatters';
import { EChartWrapper } from './EChartWrapper';

interface TrendAndRankingSectionProps {
  visibleSpecs: Specialization[];
  selectedPrimaryCode: string;
  hideLowSample: boolean;
  onSelectSpec: (code: string) => void;
}

type SortKey =
  | 'name'
  | 'role'
  | 'n_2025'
  | 'mean_2025'
  | 'exp_10_20'
  | 'yoy'
  | 'ge15k'
  | 'gt20k';

type SortDir = 'asc' | 'desc';

/** Muted, cohesive CAD/Linear palette (zero neon pink). */
const TREND_PALETTE: Record<string, string> = {
  WK: '#3B82F6',
  WD: '#0EA5E9',
  WS: '#14B8A6',
  WKO: '#60A5FA',
  WE: '#6366F1',
  WM: '#2563EB',
  PK: '#F59E0B',
  PD: '#D97706',
  PS: '#EA580C',
  PKO: '#FB923C',
  PE: '#CA8A04',
  PM: '#B45309',
  BH: '#10B981',
  BT: '#64748B',
  BG: '#8B5CF6',
};

const DEFAULT_ACTIVE_CODES = ['WK', 'PK', 'WD', 'PD', 'WKO', 'BG'];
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

function getSortValue(spec: Specialization, key: SortKey): string | number | null {
  switch (key) {
    case 'name':
      return spec.name;
    case 'role':
      return spec.role;
    case 'n_2025':
      return spec.n_2025;
    case 'mean_2025':
      return spec.series_all_mean['2025'];
    case 'exp_10_20':
      return spec.exp_2025_all?.['10-20'] ?? null;
    case 'yoy':
      return spec.yoy_2025_tab15_pct ?? null;
    case 'ge15k':
      return spec.prob_10_20_2025?.ge15k ?? null;
    case 'gt20k':
      return spec.prob_10_20_2025?.gt20k ?? null;
  }
}

export function TrendAndRankingSection({
  visibleSpecs,
  selectedPrimaryCode,
  hideLowSample,
  onSelectSpec,
}: TrendAndRankingSectionProps) {
  const { echartsTheme } = useTheme();

  const [activeCodes, setActiveCodes] = useState<string[]>(DEFAULT_ACTIVE_CODES);
  const [sortKey, setSortKey] = useState<SortKey>('mean_2025');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const visibleCodeSet = useMemo(
    () => new Set(visibleSpecs.map((s) => s.code)),
    [visibleSpecs]
  );

  const effectiveActiveSpecs = useMemo(
    () => visibleSpecs.filter((s) => activeCodes.includes(s.code)),
    [visibleSpecs, activeCodes]
  );

  const hasVisibleBg = effectiveActiveSpecs.some((s) => s.code === 'BG');

  const toggleCode = (code: string) => {
    setActiveCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const applyPreset = (preset: 'main6' | 'exec' | 'design' | 'clear') => {
    if (preset === 'clear') {
      setActiveCodes([]);
      return;
    }
    if (preset === 'main6') {
      setActiveCodes(MAIN_SIX.filter((c) => visibleCodeSet.has(c)));
      return;
    }
    if (preset === 'exec') {
      setActiveCodes(visibleSpecs.filter((s) => s.role === 'Wykonawstwo').map((s) => s.code));
      return;
    }
    setActiveCodes(visibleSpecs.filter((s) => s.role === 'Projektowanie').map((s) => s.code));
  };

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'role' ? 'asc' : 'desc');
    }
  };

  const sortedSpecs = useMemo(() => {
    const copy = [...visibleSpecs];
    copy.sort((a, b) => {
      const va = getSortValue(a, sortKey);
      const vb = getSortValue(b, sortKey);
      if (va === null && vb === null) return a.name.localeCompare(b.name, 'pl');
      if (va === null) return 1;
      if (vb === null) return -1;

      if (typeof va === 'string' && typeof vb === 'string') {
        const cmp = va.localeCompare(vb, 'pl');
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const cmp = Number(va) - Number(vb);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [visibleSpecs, sortKey, sortDir]);

  const trendOption = useMemo<EChartsOption>(() => {
    const xLabels = SERIES_YEARS.map((y) => SERIES_YEAR_LABELS[y]);
    const series: EChartsOption['series'] = [];

    for (const spec of effectiveActiveSpecs) {
      const color = TREND_PALETTE[spec.code] ?? '#71717A';
      const vals = SERIES_YEARS.map((y) => spec.series_all_mean[y]);

      // Solid reported segment: 2020–2022 (filled circles)
      const solidReported = vals.map((v, i) => {
        if (i > 2 || v === null) return null;
        return {
          value: v,
          symbol: 'circle',
          symbolSize: 6.5,
          itemStyle: { color },
        };
      });

      // Dashed estimated bridge: 2022 -> 2023_est -> 2024_est -> 2025
      // ONLY 2023_est and 2024_est are hollow emptyCircle markers; 2025 is a solid reported dot
      const estimatedBridge = vals.map((v, i) => {
        if (i < 2 || v === null) return null;
        const isEst = i === 3 || i === 4;
        return {
          value: v,
          symbol: isEst ? 'emptyCircle' : 'circle',
          symbolSize: isEst ? 7 : 7,
          itemStyle: isEst
            ? {
                color: echartsTheme.cardBg,
                borderColor: color,
                borderWidth: 2,
              }
            : { color },
        };
      });

      series.push({
        name: spec.code,
        type: 'line',
        data: solidReported,
        connectNulls: false,
        smooth: 0.12,
        lineStyle: { color, width: 2.3, type: 'solid' },
        itemStyle: { color },
        emphasis: { focus: 'series' },
      });

      const hasPost2022 = estimatedBridge.slice(3).some((d) => d !== null);
      if (hasPost2022) {
        series.push({
          name: `${spec.code}__est`,
          type: 'line',
          data: estimatedBridge,
          connectNulls: false,
          smooth: 0.12,
          lineStyle: { color, width: 2, type: 'dashed' },
          itemStyle: { color },
          emphasis: { focus: 'series' },
        });
      }
    }

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 280,
      grid: {
        top: 38,
        right: 26,
        bottom: 36,
        left: 60,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: echartsTheme.tooltipBg,
        borderColor: echartsTheme.tooltipBorder,
        borderWidth: 1,
        textStyle: {
          color: echartsTheme.tooltipText,
          fontSize: 12,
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
          const idx = items[0].dataIndex ?? 0;
          const yearKey = SERIES_YEARS[idx];
          const isEstYear = yearKey === '2023_est' || yearKey === '2024_est';

          const byCode = new Map<string, { value: number; color: string }>();
          for (const item of items) {
            const rawCode = (item.seriesName ?? '').replace('__est', '');
            if (!rawCode) continue;
            const rawVal =
              typeof item.value === 'object' && item.value !== null
                ? item.value.value
                : item.value;
            if (typeof rawVal === 'number' && !byCode.has(rawCode)) {
              byCode.set(rawCode, { value: rawVal, color: item.color ?? '#71717A' });
            }
          }

          const entries = [...byCode.entries()].sort((a, b) => b[1].value - a[1].value);
          const header = `<div style="font-weight:600;margin-bottom:6px;">
            Rok ${SERIES_YEAR_LABELS[yearKey]}
            ${isEstYear ? `<span style="font-weight:500;font-size:10.5px;color:${echartsTheme.tooltipSubText};"> · szac. z Tab. 15/16</span>` : `<span style="font-weight:500;font-size:10.5px;color:${echartsTheme.tooltipSubText};"> · dane raportowane</span>`}
          </div>`;

          if (!entries.length) {
            return header + `<div style="color:${echartsTheme.tooltipSubText};">Brak danych dla wybranych branż</div>`;
          }

          const body = entries
            .map(([code, data]) => {
              const spec = visibleSpecs.find((s) => s.code === code);
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:3px;">
                <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                  <span style="width:8px;height:8px;border-radius:999px;background:${data.color};display:inline-block;"></span>
                  <strong style="color:${echartsTheme.tooltipText};">${code}</strong>
                  <span style="font-size:11px;">${spec?.domain ?? ''}</span>
                </span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(data.value)}</span>
              </div>`;
            })
            .join('');

          return header + body;
        },
      },
      xAxis: {
        type: 'category',
        data: xLabels,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          margin: 12,
        },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k zł`,
        },
      },
      series,
    };
  }, [effectiveActiveSpecs, visibleSpecs, echartsTheme]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#3B82F6]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#3B82F6]" />
    );
  };

  return (
    <section
      id="section-c"
      className="space-y-5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#27272A] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6]">
              Sekcja C
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Szeregi 2020–2025 · Tabela TrueUp · NETTO [zł / mies.]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-xl">
            Ranking TrueUp &amp; Zmienność 2020–2025
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('main6')}
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            6 głównych
          </button>
          <button
            type="button"
            onClick={() => applyPreset('exec')}
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            Wykonawstwo
          </button>
          <button
            type="button"
            onClick={() => applyPreset('design')}
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            Projektowanie
          </button>
          <button
            type="button"
            onClick={() => applyPreset('clear')}
            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]"
          >
            Wyczyść
          </button>
        </div>
      </div>

      {/* Muted technical chips */}
      <div className="flex flex-wrap gap-1.5">
        {visibleSpecs.map((spec) => {
          const isActive = activeCodes.includes(spec.code);
          const isBg = spec.code === 'BG';
          const color = TREND_PALETTE[spec.code] ?? '#71717A';
          return (
            <button
              key={spec.code}
              type="button"
              onClick={() => toggleCode(spec.code)}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                isBg ? 'border-dashed' : ''
              } ${
                isActive
                  ? 'text-[#0F172A] dark:text-[#F4F4F5]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-zinc-500 hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:border-zinc-600 dark:hover:text-[#F4F4F5]'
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
                style={{ backgroundColor: color, opacity: isActive ? 1 : 0.65 }}
              />
              <span>{spec.code}</span>
              {isBg && (
                <span className="text-[10px] text-zinc-500 dark:text-[#A1A1AA]">(brak 2025)</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Multi-line trend chart */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
        {effectiveActiveSpecs.length > 0 ? (
          <EChartWrapper option={trendOption} height={335} />
        ) : (
          <div className="flex h-[335px] items-center justify-center text-sm text-zinc-500 dark:text-[#A1A1AA]">
            Wybierz co najmniej jedną specjalizację powyżej, aby wyświetlić trend 2020–2025.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-2 pt-2 text-[11px] text-zinc-500 dark:border-[#27272A] dark:text-[#A1A1AA]">
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">Pełne punkty</strong> (2020–2022 oraz 2025): dane raportowane ·{' '}
              <strong className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">Linia przerywana i puste kółka</strong> (
              <code className="rounded bg-zinc-200/70 px-1 text-[10px] dark:bg-zinc-800">2023_est</code>,{' '}
              <code className="rounded bg-zinc-200/70 px-1 text-[10px] dark:bg-zinc-800">2024_est</code>): wyłącznie lata szacowane.
            </span>
          </span>
          {(!hideLowSample || hasVisibleBg) && (
            <span className="inline-flex items-center gap-1 font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Geotechnika (BG): brak w edycji 2025
            </span>
          )}
        </div>
      </div>

      {/* Sortable TrueUp-style table */}
      <div>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
            Tabela rankingowa ({sortedSpecs.length} specjalizacji)
          </h3>
          <span className="text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Kliknij wiersz, aby przeładować Sekcję A i B dla tej specjalizacji.
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#27272A]">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                <th className="px-3.5 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Nazwa {renderSortIcon('name')}
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('role')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Rola {renderSortIcon('role')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('n_2025')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Próba n {renderSortIcon('n_2025')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('mean_2025')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Śr. 2025 {renderSortIcon('mean_2025')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('exp_10_20')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Śr. 10–20 lat {renderSortIcon('exp_10_20')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('yoy')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Zmiana r/r {renderSortIcon('yoy')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('ge15k')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Szansa ≥15k {renderSortIcon('ge15k')}
                  </button>
                </th>
                <th className="px-3.5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('gt20k')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#0F172A] dark:hover:text-[#F4F4F5]"
                  >
                    Szansa &gt;20k {renderSortIcon('gt20k')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
              {sortedSpecs.map((spec) => {
                const isSelected = spec.code === selectedPrimaryCode;
                const mean2025 = spec.series_all_mean['2025'];
                const exp1020 = spec.exp_2025_all?.['10-20'] ?? null;
                const yoy = spec.yoy_2025_tab15_pct;
                const ge15k = spec.prob_10_20_2025?.ge15k;
                const gt20k = spec.prob_10_20_2025?.gt20k;

                return (
                  <tr
                    key={spec.code}
                    onClick={() => onSelectSpec(spec.code)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSpec(spec.code);
                      }
                    }}
                    className={`cursor-pointer transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${
                      isSelected
                        ? 'bg-[#3B82F6]/[0.07] hover:bg-[#3B82F6]/[0.11] dark:bg-[#3B82F6]/[0.12] dark:hover:bg-[#3B82F6]/[0.16]'
                        : 'bg-[#FFFFFF] hover:bg-[#F8FAFC] dark:bg-[#121215] dark:hover:bg-[#18181B]'
                    }`}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex w-10 shrink-0 items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-tight ${
                            isSelected
                              ? 'bg-[#3B82F6] text-white'
                              : 'bg-zinc-100 text-[#0F172A] dark:bg-[#18181B] dark:text-[#F4F4F5]'
                          }`}
                        >
                          {spec.code}
                        </span>
                        <span className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                          {spec.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${getRoleBadgeClasses(
                          spec.role
                        )}`}
                      >
                        {spec.role}
                      </span>
                    </td>

                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {spec.n_2025 !== null ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span className="font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                            {formatInt(spec.n_2025)}
                          </span>
                          {spec.low_sample && (
                            <span
                              title="Mała próba (n < 200) — interpretuj ostrożnie"
                              className="inline-flex items-center gap-0.5 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-1 py-0.5 text-[9.5px] font-semibold text-[#B45309] dark:text-[#FBBF24]"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              &lt;200
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-zinc-400">brak</span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                      {mean2025 !== null ? formatPln(mean2025) : <span className="font-normal text-zinc-400">—</span>}
                    </td>

                    <td className="px-3 py-2.5 text-right font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                      {exp1020 !== null ? formatPln(exp1020) : <span className="font-normal text-zinc-400">—</span>}
                    </td>

                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {yoy !== undefined ? (
                        <span
                          className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                            yoy > 0
                              ? 'bg-[#10B981]/10 text-[#047857] dark:text-[#34D399]'
                              : yoy < 0
                              ? 'bg-[#EF4444]/10 text-[#B91C1C] dark:text-[#F87171]'
                              : 'bg-zinc-100 text-zinc-500 dark:bg-[#18181B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {formatSignedPct(yoy, 1)}
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {ge15k !== undefined ? (
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-sm bg-zinc-200 dark:bg-zinc-800">
                            <div
                              className="h-full bg-[#3B82F6]"
                              style={{ width: `${Math.min(100, (ge15k / 60) * 100)}%` }}
                            />
                          </div>
                          <span className="w-11 text-right font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                            {formatPct(ge15k, 1)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5 text-right tabular-nums">
                      {gt20k !== undefined ? (
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-sm bg-zinc-200 dark:bg-zinc-800">
                            <div
                              className="h-full bg-[#10B981]"
                              style={{ width: `${Math.min(100, (gt20k / 20) * 100)}%` }}
                            />
                          </div>
                          <span className="w-11 text-right font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                            {formatPct(gt20k, 1)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
