import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertCircle, AlertTriangle, ArrowLeftRight, Info, Sliders } from 'lucide-react';
import {
  getCompareColor,
  getRoleColor,
  useTheme,
} from '../context/ThemeContext';
import {
  EXPERIENCE_LABELS,
  EXPERIENCE_ORDER,
  type DistributionsDataset,
  type ExperienceKey,
  type Specialization,
} from '../types/salary';
import {
  formatInt,
  formatPct,
  formatPln,
  formatSignedPln,
  hexToRgba,
} from '../utils/formatters';
import { calculatePercentile, salaryToContinuousX } from '../utils/percentile';
import { EChartWrapper } from './EChartWrapper';

interface BellCurveSectionProps {
  visibleSpecs: Specialization[];
  allSpecs: Specialization[];
  distributions: DistributionsDataset;
  primaryCode: string;
  compareCode: string | null;
  experience: ExperienceKey;
  userSalary: number;
  onPrimaryChange: (code: string) => void;
  onCompareChange: (code: string | null) => void;
  onExperienceChange: (exp: ExperienceKey) => void;
  onUserSalaryChange: (salary: number) => void;
}

const QUICK_SALARIES = [7000, 10000, 15000, 20000];

export function BellCurveSection({
  visibleSpecs,
  allSpecs,
  distributions,
  primaryCode,
  compareCode,
  experience,
  userSalary,
  onPrimaryChange,
  onCompareChange,
  onExperienceChange,
  onUserSalaryChange,
}: BellCurveSectionProps) {
  const { echartsTheme } = useTheme();

  const primarySpec = useMemo(
    () => allSpecs.find((s) => s.code === primaryCode) ?? visibleSpecs[0],
    [allSpecs, visibleSpecs, primaryCode]
  );

  const compareSpec = useMemo(
    () => (compareCode ? allSpecs.find((s) => s.code === compareCode) ?? null : null),
    [allSpecs, compareCode]
  );

  const primaryDist = primarySpec
    ? distributions.by_spec[primarySpec.code]?.[experience] ?? null
    : null;
  const compareDist = compareSpec
    ? distributions.by_spec[compareSpec.code]?.[experience] ?? null
    : null;

  const primaryMean = primarySpec?.exp_2025_all?.[experience] ?? null;
  const compareMean = compareSpec?.exp_2025_all?.[experience] ?? null;

  const primaryColor = primarySpec ? getRoleColor(primarySpec.role) : '#3B82F6';
  const compareColor =
    primarySpec && compareSpec
      ? getCompareColor(primarySpec.role, compareSpec.role)
      : '#F59E0B';

  const primaryPct = useMemo(
    () => (primaryDist ? calculatePercentile(userSalary, primaryDist) : null),
    [userSalary, primaryDist]
  );
  const comparePct = useMemo(
    () => (compareDist ? calculatePercentile(userSalary, compareDist) : null),
    [userSalary, compareDist]
  );

  const option = useMemo<EChartsOption>(() => {
    if (!primarySpec || !primaryDist) {
      return {};
    }

    const brackets = distributions.brackets;
    const highlightIdx = primaryPct?.bracketIndex ?? -1;
    const userX = salaryToContinuousX(userSalary);
    const maxVal = Math.max(...primaryDist, ...(compareDist ?? [0]), 10);
    const yMax = Math.ceil((maxVal * 1.2) / 5) * 5;

    const markLineData: Array<Record<string, unknown>> = [];

    if (primaryMean !== null) {
      const meanX = salaryToContinuousX(primaryMean);
      const meanIsLeftOfUser = meanX <= userX;
      markLineData.push({
        name: `Śr. ${primarySpec.code}`,
        xAxis: meanX,
        lineStyle: {
          color: primaryColor,
          width: 2,
          type: 'dashed',
        },
        label: {
          show: true,
          position: 'end',
          rotate: 0,
          align: meanIsLeftOfUser ? 'right' : 'left',
          formatter: `Śr. ${primarySpec.code}: ${formatPln(primaryMean)}`,
          color: primaryColor,
          backgroundColor: echartsTheme.cardBg,
          borderColor: hexToRgba(primaryColor, 0.45),
          borderWidth: 1,
          borderRadius: 4,
          padding: [3, 7],
          fontSize: 10.5,
          fontWeight: 600,
          distance: 6,
        },
      });
    }

    if (compareSpec && compareDist && compareMean !== null) {
      markLineData.push({
        name: `Śr. ${compareSpec.code}`,
        xAxis: salaryToContinuousX(compareMean),
        lineStyle: {
          color: compareColor,
          width: 1.8,
          type: 'dotted',
        },
        label: {
          show: true,
          position: 'insideEndTop',
          rotate: 0,
          formatter: `Śr. ${compareSpec.code}: ${formatPln(compareMean)}`,
          color: compareColor,
          backgroundColor: echartsTheme.cardBg,
          borderColor: hexToRgba(compareColor, 0.45),
          borderWidth: 1,
          borderRadius: 4,
          padding: [3, 7],
          fontSize: 10.5,
          fontWeight: 600,
          distance: [0, 8],
        },
      });
    }

    markLineData.push({
      name: 'Twoje zarobki',
      xAxis: userX,
      lineStyle: {
        color: echartsTheme.userLine,
        width: 2.2,
        type: 'solid',
      },
      label: {
        show: true,
        position: 'end',
        rotate: 0,
        formatter: `Ty: ${formatPln(userSalary)}`,
        color: '#FFFFFF',
        backgroundColor: echartsTheme.userLine,
        borderRadius: 4,
        padding: [4, 8],
        fontSize: 11,
        fontWeight: 600,
        distance: 28,
      },
    });

    const series: EChartsOption['series'] = [
      {
        name: `${primarySpec.code} — udział [%]`,
        type: 'bar',
        xAxisIndex: 0,
        barWidth: compareDist ? '44%' : '62%',
        data: primaryDist.map((val, idx) => ({
          value: val,
          itemStyle: {
            color:
              idx === highlightIdx
                ? hexToRgba(primaryColor, echartsTheme.isDark ? 0.85 : 0.78)
                : hexToRgba(primaryColor, echartsTheme.barInactiveAlpha),
            borderColor:
              idx === highlightIdx ? primaryColor : hexToRgba(primaryColor, 0.35),
            borderWidth: idx === highlightIdx ? 1.5 : 0.5,
            borderRadius: [3, 3, 0, 0],
          },
        })),
        z: 2,
      },
      {
        name: `${primarySpec.code} — krzywa gęstości`,
        type: 'line',
        xAxisIndex: 0,
        smooth: 0.45,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        data: primaryDist,
        lineStyle: { color: primaryColor, width: 2.4 },
        itemStyle: { color: primaryColor },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: hexToRgba(primaryColor, echartsTheme.isDark ? 0.25 : 0.18) },
              { offset: 1, color: hexToRgba(primaryColor, 0.01) },
            ],
          },
        },
        z: 4,
      },
    ];

    if (compareSpec && compareDist) {
      series.push(
        {
          name: `${compareSpec.code} — udział [%]`,
          type: 'bar',
          xAxisIndex: 0,
          barWidth: '40%',
          barGap: '8%',
          data: compareDist.map((val, idx) => ({
            value: val,
            itemStyle: {
              color:
                idx === highlightIdx
                  ? hexToRgba(compareColor, echartsTheme.isDark ? 0.7 : 0.62)
                  : hexToRgba(compareColor, echartsTheme.isDark ? 0.22 : 0.18),
              borderColor:
                idx === highlightIdx ? compareColor : hexToRgba(compareColor, 0.3),
              borderWidth: idx === highlightIdx ? 1.5 : 0.5,
              borderRadius: [3, 3, 0, 0],
            },
          })),
          z: 1,
        },
        {
          name: `${compareSpec.code} — krzywa gęstości`,
          type: 'line',
          xAxisIndex: 0,
          smooth: 0.45,
          symbol: 'circle',
          symbolSize: 5,
          showSymbol: false,
          data: compareDist,
          lineStyle: { color: compareColor, width: 2, type: 'dashed' },
          itemStyle: { color: compareColor },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: hexToRgba(compareColor, echartsTheme.isDark ? 0.16 : 0.12) },
                { offset: 1, color: hexToRgba(compareColor, 0.0) },
              ],
            },
          },
          z: 3,
        }
      );
    }

    series.push({
      name: 'Linie odniesienia',
      type: 'line',
      xAxisIndex: 1,
      yAxisIndex: 0,
      data: [],
      silent: true,
      tooltip: { show: false },
      markLine: {
        silent: true,
        symbol: ['none', 'none'],
        animation: false,
        data: markLineData as never,
      },
      z: 6,
    });

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 320,
      grid: {
        top: 66,
        right: 22,
        bottom: 42,
        left: 48,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
          shadowStyle: {
            color: hexToRgba(echartsTheme.textPrimary, echartsTheme.isDark ? 0.06 : 0.04),
          },
        },
        backgroundColor: echartsTheme.tooltipBg,
        borderColor: echartsTheme.tooltipBorder,
        borderWidth: 1,
        textStyle: {
          color: echartsTheme.tooltipText,
          fontSize: 12,
          fontFamily: 'Inter, sans-serif',
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params];
          if (!items.length) return '';
          const first = items[0] as { axisValueLabel?: string; dataIndex?: number };
          const idx = first.dataIndex ?? 0;
          const label = first.axisValueLabel ?? brackets[idx];
          const isUserBracket = idx === highlightIdx;
          const rows: string[] = [
            `<div style="font-weight:600;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
              <span>Przedział ${label} netto</span>
              ${isUserBracket ? `<span style="font-size:10px;padding:1px 6px;border-radius:4px;background:${hexToRgba(echartsTheme.userLine, 0.15)};color:${echartsTheme.userLine};">Twój przedział</span>` : ''}
            </div>`,
          ];

          const pVal = primaryDist[idx] ?? 0;
          rows.push(
            `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${primaryColor};display:inline-block;"></span>
                ${primarySpec.code} (${primarySpec.role})
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPct(pVal, 2)}</span>
            </div>`
          );

          if (compareSpec && compareDist) {
            const cVal = compareDist[idx] ?? 0;
            rows.push(
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:3px;">
                <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                  <span style="width:8px;height:8px;border-radius:2px;background:${compareColor};display:inline-block;"></span>
                  ${compareSpec.code} (${compareSpec.role})
                </span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPct(cVal, 2)}</span>
              </div>`
            );
          }

          return rows.join('');
        },
      },
      xAxis: [
        {
          type: 'category',
          data: brackets,
          axisLine: { lineStyle: { color: echartsTheme.axisLine } },
          axisTick: { show: false },
          axisLabel: {
            color: (val?: string | number) => {
              const i = brackets.indexOf(String(val ?? ''));
              return i === highlightIdx ? echartsTheme.textPrimary : echartsTheme.textSecondary;
            },
            fontWeight: 500,
            fontSize: 11,
            margin: 12,
            formatter: (val: string) => {
              const i = brackets.indexOf(val);
              return i === highlightIdx ? `{active|${val}}` : val;
            },
            rich: {
              active: {
                color: echartsTheme.textPrimary,
                fontWeight: 700,
                fontSize: 11,
                backgroundColor: hexToRgba(echartsTheme.userLine, echartsTheme.isDark ? 0.22 : 0.12),
                borderRadius: 4,
                padding: [2, 5],
              },
            },
          },
        },
        {
          type: 'value',
          min: -0.5,
          max: brackets.length - 0.5,
          show: false,
        },
      ],
      yAxis: {
        type: 'value',
        min: 0,
        max: yMax,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${v}%`,
        },
      },
      series,
    };
  }, [
    primarySpec,
    primaryDist,
    primaryMean,
    primaryColor,
    compareSpec,
    compareDist,
    compareMean,
    compareColor,
    distributions.brackets,
    userSalary,
    primaryPct,
    echartsTheme,
  ]);

  const handleNumberInput = (raw: string) => {
    const parsed = parseInt(raw.replace(/[^\d]/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      onUserSalaryChange(Math.min(25000, Math.max(3000, parsed)));
    }
  };

  const diffFromPrimaryMean = primaryMean !== null ? userSalary - primaryMean : null;

  return (
    <section
      id="section-a"
      className="scroll-mt-16 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#27272A] lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6]">
              Sekcja A
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Udział [%] w przedziałach płacowych · NETTO [zł]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-xl">
            Interaktywna Krzywa Dzwonowa &amp; Kalkulator Percentyla
          </h2>
        </div>

        {/* Selectors */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="spec-primary"
              className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]"
            >
              Specjalizacja główna
            </label>
            <select
              id="spec-primary"
              value={primarySpec?.code ?? ''}
              onChange={(e) => {
                const next = e.target.value;
                onPrimaryChange(next);
                if (next === compareCode) onCompareChange(null);
              }}
              className="h-9 min-w-[210px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#3B82F6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#F4F4F5]"
            >
              {visibleSpecs.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                  {s.low_sample ? (s.n_2025 !== null ? ` (n=${s.n_2025})` : ' (brak 2025)') : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="spec-compare"
              className="flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Porównaj z drugą specjalizacją
            </label>
            <select
              id="spec-compare"
              value={compareCode ?? ''}
              onChange={(e) => onCompareChange(e.target.value || null)}
              className="h-9 min-w-[210px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#3B82F6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#F4F4F5]"
            >
              <option value="">Brak (tylko główna)</option>
              {visibleSpecs
                .filter((s) => s.code !== primarySpec?.code)
                .map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                    {s.low_sample ? (s.n_2025 !== null ? ` (n=${s.n_2025})` : ' (brak 2025)') : ''}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Experience buttons */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Staż pracy">
          <span className="mr-1 text-xs font-medium text-zinc-500 dark:text-[#A1A1AA]">
            Staż:
          </span>
          {EXPERIENCE_ORDER.map((exp) => {
            const active = exp === experience;
            return (
              <button
                key={exp}
                type="button"
                onClick={() => onExperienceChange(exp)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-[#3B82F6]'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-zinc-600 hover:border-zinc-300 hover:text-[#0F172A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:border-zinc-600 dark:hover:text-[#F4F4F5]'
                }`}
              >
                {EXPERIENCE_LABELS[exp]}
              </button>
            );
          })}
        </div>

        {/* Legend items */}
        {primarySpec && (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F4F4F5]">
              <span
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: primaryColor }}
              />
              {primarySpec.code}
              {primarySpec.low_sample && primarySpec.n_2025 !== null && (
                <span className="inline-flex items-center gap-0.5 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309] tabular-nums dark:text-[#FBBF24]">
                  n={primarySpec.n_2025}
                </span>
              )}
            </span>
            {compareSpec && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                <span
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: compareColor }}
                />
                {compareSpec.code}
                {!compareDist && (
                  <span className="text-[11px] font-normal text-[#B45309] dark:text-[#FBBF24]">
                    (brak rozkładu w PDF)
                  </span>
                )}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main layout: Chart + Interactive Percentile Calculator */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          {primaryDist ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
              <EChartWrapper option={option} height={355} />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-2 pt-2 text-[11px] text-zinc-500 dark:border-[#27272A] dark:text-[#A1A1AA]">
                <span className="inline-flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Ostatni przedział &gt;20k jest otwarty (w badaniu ucięty jako 20 000 zł).
                </span>
                <span className="tabular-nums">
                  {distributions.source}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-[385px] flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-[#F8FAFC] p-6 text-center dark:border-zinc-700 dark:bg-[#18181B]/60">
              <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
                Brak danych w źródle (PDF)
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-[#A1A1AA]">
                Dla kombinacji{' '}
                <strong className="text-[#0F172A] dark:text-[#F4F4F5]">
                  {primarySpec?.code} · {EXPERIENCE_LABELS[experience]}
                </strong>{' '}
                w pliku źródłowym Builder 03/2026 nie opublikowano rozkładu przedziałowego (wartość{' '}
                <code className="rounded bg-zinc-200/70 px-1 text-[11px] dark:bg-zinc-800">null</code>{' '}
                w JSON).
                {primaryMean !== null && (
                  <span className="mt-1 block tabular-nums">
                    Raportowana średnia dla tego segmentu wynosi jednak{' '}
                    <strong className="text-[#0F172A] dark:text-[#F4F4F5]">
                      {formatPln(primaryMean)}
                    </strong>.
                  </span>
                )}
                {primarySpec?.code === 'BG' && (
                  <span className="mt-1 block">
                    Geotechnika (BG) została pominięta w edycji Builder 03/2026 za 2025 r. — nie ekstrapolujemy brakujących danych.
                  </span>
                )}
              </p>
            </div>
          )}
        </div>

        {/* Interactive Calculator Panel */}
        <div className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#27272A] dark:bg-[#18181B] xl:col-span-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              <Sliders className="h-4 w-4 text-[#3B82F6]" />
              Gdzie jesteś na tle branży?
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-[#A1A1AA]">
              Wpisz lub przesuń suwak miesięcznych zarobków netto [zł].
            </p>

            <div className="mt-4 space-y-3">
              <div className="relative">
                <label htmlFor="user-salary-input" className="sr-only">
                  Twoje zarobki netto w zł
                </label>
                <input
                  id="user-salary-input"
                  type="number"
                  min={3000}
                  max={25000}
                  step={100}
                  value={userSalary}
                  onChange={(e) => handleNumberInput(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#E2E8F0] bg-[#FFFFFF] pl-3.5 pr-16 text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#3B82F6] focus:outline-none dark:border-[#27272A] dark:bg-[#121215] dark:text-[#F4F4F5]"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500 dark:text-[#A1A1AA]">
                  zł netto
                </span>
              </div>

              <div>
                <input
                  id="user-salary-slider"
                  type="range"
                  min={3000}
                  max={25000}
                  step={100}
                  value={userSalary}
                  onChange={(e) => onUserSalaryChange(Number(e.target.value))}
                  aria-label="Suwak twoich zarobków netto"
                  className="salary-slider"
                  style={{ '--slider-accent': echartsTheme.userLine } as React.CSSProperties}
                />
                <div className="mt-1 flex justify-between text-[10px] font-medium text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
                  <span>3 000 zł</span>
                  <span>14 000 zł</span>
                  <span>25 000 zł</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_SALARIES.map((val) => {
                  const active = userSalary === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUserSalaryChange(val)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-[#E2E8F0] bg-[#FFFFFF] text-zinc-600 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#121215] dark:text-[#A1A1AA] dark:hover:border-zinc-600'
                      }`}
                    >
                      {formatInt(val)} zł
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 dark:border-[#27272A] dark:bg-[#121215]">
              {primaryPct && primarySpec ? (
                <>
                  <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
                    <span>
                      Przybliżony percentyl ({primarySpec.code}, {experience})
                    </span>
                    <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-semibold text-[#0F172A] tabular-nums dark:bg-[#18181B] dark:text-[#F4F4F5]">
                      {primaryPct.bracketLabel}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-3xl font-bold tracking-tight text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                      {primaryPct.isOpenTopBracket
                        ? `≥ ${formatPct(primaryPct.percentile, 1)}`
                        : formatPct(primaryPct.percentile, 1)}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-[#A1A1AA]">
                      wyżej niż ok.{' '}
                      <strong className="text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                        {Math.round(primaryPct.percentile)}%
                      </strong>
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-sm bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${Math.min(100, Math.max(2, primaryPct.percentile))}%`,
                        backgroundColor: primaryColor,
                      }}
                    />
                  </div>

                  {primaryPct.isOpenTopBracket && (
                    <div className="mt-3 flex items-start gap-2 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-2.5 text-[11px] leading-relaxed text-[#92400E] dark:text-[#FCD34D]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="tabular-nums">
                        Przedział <strong>&gt;20k</strong> jest otwarty — w środku znajduje się{' '}
                        <strong>{formatPct(primaryPct.topBracketSharePct, 1)}</strong> badanych.
                        Nie interpolujemy wewnątrz niego.
                      </span>
                    </div>
                  )}

                  <div className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-2.5 text-xs dark:border-[#27272A]">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 dark:text-[#A1A1AA]">Średnia segmentu</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                        {primaryMean !== null ? formatPln(primaryMean) : 'brak'}
                      </span>
                    </div>
                    {diffFromPrimaryMean !== null && (
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500 dark:text-[#A1A1AA]">Różnica vs średnia</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            diffFromPrimaryMean >= 0
                              ? 'text-[#059669] dark:text-[#34D399]'
                              : 'text-[#DC2626] dark:text-[#F87171]'
                          }`}
                        >
                          {formatSignedPln(diffFromPrimaryMean)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 dark:text-[#A1A1AA]">Udział w przedziale</span>
                      <span className="font-medium text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                        {formatPct(primaryPct.bracketSharePct, 1)}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center text-xs text-zinc-500 dark:text-[#A1A1AA]">
                  Brak rozkładu źródłowego dla wybranej kombinacji — nie można wyliczyć percentyla.
                </div>
              )}
            </div>

            {compareSpec && (
              <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 dark:border-[#27272A] dark:bg-[#121215]">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F4F4F5]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: compareColor }}
                    />
                    Porównanie: {compareSpec.code}
                  </span>
                  {comparePct ? (
                    <span className="font-bold text-[#0F172A] tabular-nums dark:text-[#F4F4F5]">
                      {comparePct.isOpenTopBracket
                        ? `≥ ${formatPct(comparePct.percentile, 1)}`
                        : formatPct(comparePct.percentile, 1)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-500">brak w PDF</span>
                  )}
                </div>
                {compareMean !== null && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
                    <span>Średnia {compareSpec.code} ({experience})</span>
                    <span>{formatPln(compareMean)}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-zinc-500 dark:text-[#A1A1AA]">
            Metoda: suma % niższych przedziałów + interpolacja liniowa w bieżącym przedziale
            (znormalizowane do 100%).
          </p>
        </div>
      </div>
    </section>
  );
}
