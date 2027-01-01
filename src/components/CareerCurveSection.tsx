import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertCircle, AlertTriangle, ShieldCheck, TrendingDown } from 'lucide-react';
import {
  getCompareColor,
  getRoleColor,
  SEMANTIC_COLORS,
  useTheme,
} from '../context/ThemeContext';
import {
  EXPERIENCE_LABELS,
  EXPERIENCE_ORDER,
  type ExperienceKey,
  type Specialization,
} from '../types/salary';
import {
  formatPln,
  formatSignedPct,
  formatSignedPln,
  hexToRgba,
} from '../utils/formatters';
import { EChartWrapper } from './EChartWrapper';

interface CareerCurveSectionProps {
  allSpecs: Specialization[];
  primaryCode: string;
  compareCode: string | null;
  experience: ExperienceKey;
  showPiibOverlay: boolean;
  onTogglePiibOverlay: () => void;
}

const PII_ELIGIBLE_CODES = new Set(['WK', 'PK', 'WD', 'PD', 'WS', 'PS']);

export function CareerCurveSection({
  allSpecs,
  primaryCode,
  compareCode,
  experience,
  showPiibOverlay,
  onTogglePiibOverlay,
}: CareerCurveSectionProps) {
  const { echartsTheme } = useTheme();

  const primarySpec = useMemo(
    () => allSpecs.find((s) => s.code === primaryCode) ?? null,
    [allSpecs, primaryCode]
  );
  const compareSpec = useMemo(
    () => (compareCode ? allSpecs.find((s) => s.code === compareCode) ?? null : null),
    [allSpecs, compareCode]
  );

  const primaryColor = primarySpec ? getRoleColor(primarySpec.role) : '#3B82F6';
  const compareColor =
    primarySpec && compareSpec
      ? getCompareColor(primarySpec.role, compareSpec.role)
      : '#F59E0B';

  const hasPrimaryPiibExp = Boolean(
    primarySpec && PII_ELIGIBLE_CODES.has(primarySpec.code) && primarySpec.piib_licensed.exp_2025
  );
  const hasComparePiibExp = Boolean(
    compareSpec && PII_ELIGIBLE_CODES.has(compareSpec.code) && compareSpec.piib_licensed.exp_2025
  );

  const ceilingInfo = useMemo(() => {
    const check = (spec: Specialization | null) => {
      if (!spec?.exp_2025_all) return null;
      const v1020 = spec.exp_2025_all['10-20'];
      const v20p = spec.exp_2025_all['20+'];
      if (v1020 === null || v20p === null) return null;
      if (v20p < v1020) {
        return {
          code: spec.code,
          v1020,
          v20p,
          diffPln: v20p - v1020,
          diffPct: ((v20p - v1020) / v1020) * 100,
        };
      }
      return null;
    };
    return {
      primary: check(primarySpec),
      compare: check(compareSpec),
    };
  }, [primarySpec, compareSpec]);

  const option = useMemo<EChartsOption>(() => {
    if (!primarySpec?.exp_2025_all) return {};

    const labels = EXPERIENCE_ORDER.map((k) => EXPERIENCE_LABELS[k]);
    const activeExpIdx = EXPERIENCE_ORDER.indexOf(experience);
    const series: EChartsOption['series'] = [];

    const primaryData = EXPERIENCE_ORDER.map((k, idx) => {
      const val = primarySpec.exp_2025_all?.[k] ?? null;
      if (val === null) return null;
      if (idx === activeExpIdx) {
        return {
          value: val,
          symbolSize: 11,
          itemStyle: {
            color: primaryColor,
            borderColor: echartsTheme.cardBg,
            borderWidth: 2.5,
          },
        };
      }
      return val;
    });

    series.push({
      name: `${primarySpec.code} — ogół`,
      type: 'line',
      data: primaryData,
      smooth: 0.2,
      connectNulls: false,
      symbol: 'circle',
      symbolSize: 6.5,
      lineStyle: { color: primaryColor, width: 2.6 },
      itemStyle: { color: primaryColor },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: hexToRgba(primaryColor, echartsTheme.isDark ? 0.14 : 0.1) },
            { offset: 1, color: hexToRgba(primaryColor, 0) },
          ],
        },
      },
      z: 4,
    });

    if (showPiibOverlay && hasPrimaryPiibExp && primarySpec.piib_licensed.exp_2025) {
      const piibMap = primarySpec.piib_licensed.exp_2025;
      series.push({
        name: `${primarySpec.code} — uprawnieni PIIB`,
        type: 'line',
        data: EXPERIENCE_ORDER.map((k) => piibMap[k] ?? null),
        smooth: 0.2,
        connectNulls: false,
        symbol: 'diamond',
        symbolSize: 7.5,
        lineStyle: { color: SEMANTIC_COLORS.PIIB, width: 2.2, type: 'dashed' },
        itemStyle: { color: SEMANTIC_COLORS.PIIB },
        z: 5,
      });
    }

    if (compareSpec?.exp_2025_all) {
      series.push({
        name: `${compareSpec.code} — ogół`,
        type: 'line',
        data: EXPERIENCE_ORDER.map((k) => compareSpec.exp_2025_all?.[k] ?? null),
        smooth: 0.2,
        connectNulls: false,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: compareColor, width: 2.2 },
        itemStyle: { color: compareColor },
        z: 3,
      });

      if (showPiibOverlay && hasComparePiibExp && compareSpec.piib_licensed.exp_2025) {
        const piibCmp = compareSpec.piib_licensed.exp_2025;
        series.push({
          name: `${compareSpec.code} — uprawnieni PIIB`,
          type: 'line',
          data: EXPERIENCE_ORDER.map((k) => piibCmp[k] ?? null),
          smooth: 0.2,
          connectNulls: false,
          symbol: 'diamond',
          symbolSize: 6.5,
          lineStyle: { color: '#059669', width: 1.8, type: 'dotted' },
          itemStyle: { color: '#059669' },
          z: 3,
        });
      }
    }

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 320,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 16,
        itemHeight: 8,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
      },
      grid: {
        top: 44,
        right: 24,
        bottom: 38,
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
            axisValueLabel?: string;
            seriesName?: string;
            value?: number | { value: number } | null;
            color?: string;
          }>;
          if (!items.length) return '';
          const header = `<div style="font-weight:600;margin-bottom:6px;">Staż: ${items[0].axisValueLabel}</div>`;
          const lines = items
            .map((item) => {
              const rawVal =
                typeof item.value === 'object' && item.value !== null
                  ? item.value.value
                  : item.value;
              const formatted =
                typeof rawVal === 'number' ? formatPln(rawVal) : 'brak danych';
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:3px;">
                <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                  <span style="width:8px;height:8px;border-radius:999px;background:${item.color};display:inline-block;"></span>
                  ${item.seriesName}
                </span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatted}</span>
              </div>`;
            })
            .join('');
          return header + lines;
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        axisLabel: {
          color: (val?: string | number) =>
            String(val ?? '') === EXPERIENCE_LABELS[experience]
              ? echartsTheme.textPrimary
              : echartsTheme.textSecondary,
          fontWeight: 500,
          fontSize: 11.5,
          margin: 12,
          formatter: (val: string) =>
            val === EXPERIENCE_LABELS[experience] ? `{active|${val}}` : val,
          rich: {
            active: {
              color: echartsTheme.textPrimary,
              fontWeight: 700,
              fontSize: 11.5,
              backgroundColor: hexToRgba(primaryColor, echartsTheme.isDark ? 0.24 : 0.12),
              borderRadius: 4,
              padding: [2, 6],
            },
          },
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
  }, [
    primarySpec,
    compareSpec,
    primaryColor,
    compareColor,
    experience,
    showPiibOverlay,
    hasPrimaryPiibExp,
    hasComparePiibExp,
    echartsTheme,
  ]);

  return (
    <section
      id="section-b"
      className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#27272A] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6]">
              Sekcja B
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
              Średnie wg stażu · 2025 · NETTO [zł / mies.]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-xl">
            Krzywa kariery i &bdquo;Sufit płacowy&rdquo; (&lt;1 → 20+ lat)
          </h2>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <button
            type="button"
            role="switch"
            aria-checked={showPiibOverlay}
            onClick={onTogglePiibOverlay}
            className={`inline-flex items-center gap-2.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
              showPiibOverlay
                ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#047857] dark:border-[#10B981]/45 dark:bg-[#10B981]/12 dark:text-[#34D399]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#F4F4F5] dark:hover:border-zinc-600'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
            <span>Nałóż tylko uprawnionych (PIIB 2025)</span>
            <span
              className={`relative ml-1 inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
                showPiibOverlay ? 'bg-[#10B981]' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                  showPiibOverlay ? 'translate-x-[17px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>

          {showPiibOverlay && primarySpec && !hasPrimaryPiibExp && (
            <span className="text-[11px] text-[#B45309] dark:text-[#FBBF24]">
              Rozbicie PIIB 2025 wg stażu dostępne dla: WK, PK, WD, PD, WS, PS.
            </span>
          )}
          {showPiibOverlay && primarySpec && hasPrimaryPiibExp && primarySpec.piib_licensed.low_sample && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#B45309] tabular-nums dark:text-[#FBBF24]">
              <AlertTriangle className="h-3 w-3" />
              Podpróba PIIB dla {primarySpec.code}: n = {primarySpec.piib_licensed.n_2025} (&lt; 200)
            </span>
          )}
        </div>
      </div>

      {/* Ceiling badges */}
      {(ceilingInfo.primary || ceilingInfo.compare) && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {[ceilingInfo.primary, ceilingInfo.compare]
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .map((info) => (
              <div
                key={info.code}
                className="inline-flex items-center gap-2 rounded-md border border-[#EF4444]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#B91C1C] dark:border-[#EF4444]/35 dark:bg-[#7F1D1D]/20 dark:text-[#FCA5A5]"
              >
                <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">
                  <strong>Sufit płacowy ({info.code}):</strong> 20+ lat ({formatPln(info.v20p)})
                  jest niżej niż 10–20 lat ({formatPln(info.v1020)}) o{' '}
                  <strong>
                    {formatSignedPln(info.diffPln)} ({formatSignedPct(info.diffPct, 1)})
                  </strong>
                </span>
              </div>
            ))}
        </div>
      )}

      <div className="mt-4">
        {primarySpec?.exp_2025_all ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
            <EChartWrapper option={option} height={310} />
          </div>
        ) : (
          <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-[#F8FAFC] p-6 text-center dark:border-zinc-700 dark:bg-[#18181B]/60">
            <AlertCircle className="h-7 w-7 text-[#F59E0B]" />
            <h3 className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-[#F4F4F5]">
              Brak danych 2025 w źródle (PDF)
            </h3>
            <p className="mt-1 max-w-md text-xs text-zinc-500 dark:text-[#A1A1AA]">
              {primarySpec?.note ??
                'Dla tej specjalizacji brak średnich wg stażu za 2025 r. w raporcie Builder 03/2026.'}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-[#A1A1AA]">
        <span>
          Podkreślony punkt odpowiada stażowi wybranemu w Sekcji A ({EXPERIENCE_LABELS[experience]}).
        </span>
        {primarySpec?.code === 'PKO' && (
          <span className="text-[#B45309] dark:text-[#FBBF24]">
            Uwaga: dla PKO w przedziale 20+ lat brak danych w PDF (wartość{' '}
            <code className="rounded bg-[#F59E0B]/15 px-1 text-[10px]">null</code>).
          </span>
        )}
      </div>
    </section>
  );
}
