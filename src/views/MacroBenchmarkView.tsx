import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, Building2, Landmark } from 'lucide-react';
import { SEMANTIC_COLORS, useTheme } from '../context/ThemeContext';
import type { SalariesDataset } from '../types/salary';
import { formatInt, formatPln } from '../utils/formatters';
import { EChartWrapper } from '../components/EChartWrapper';

interface MacroBenchmarkViewProps {
  salaries: SalariesDataset;
}

export function MacroBenchmarkView({ salaries }: MacroBenchmarkViewProps) {
  const { echartsTheme } = useTheme();
  const macro = salaries.macro_official_gross_pln;

  // Chart 1: GUS BSW X 2024 Dumbbell (D1 - Median - D7 - D9)
  const bswOption = useMemo<EChartsOption>(() => {
    // Reverse so 215 appears at top
    const rows = [...macro.gus_bsw_2024_10].reverse();
    const yLabels = rows.map((r) => {
      if (r.code === '214') return '214 · Inżynierowie\n(bez elektrotech.)';
      if (r.code === '215') return '215 · Inżynierowie\nelektrotechnologii';
      if (r.code === '216') return '216 · Architekci,\ngeodeci, projektanci';
      return 'ALL · Ogół zawodów\nw Polsce (BSW)';
    });

    const rangeData = rows.map((r, idx) => [
      idx,
      r.d1 ?? -1,
      r.d7 ?? -1,
      r.d9 ?? -1,
    ]);

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 320,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 12,
        itemHeight: 12,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
        data: ['D1 (10. pct)', 'Mediana (50. pct)', 'D7 (70. pct)', 'D9 (90. pct)'],
      },
      grid: {
        top: 44,
        right: 36,
        bottom: 34,
        left: 148,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'line',
          lineStyle: { color: echartsTheme.splitLine, type: 'solid', width: 1 },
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
          const list = (Array.isArray(params) ? params : [params]) as Array<{
            dataIndex?: number;
          }>;
          const r = rows[list[0]?.dataIndex ?? 0];
          if (!r) return '';
          const lines: string[] = [
            `<div style="font-weight:600;margin-bottom:6px;">${r.code} — ${r.name}</div>`,
          ];
          if (r.d1 !== undefined) {
            lines.push(
              `<div style="display:flex;justify-content:space-between;gap:18px;margin-top:2px;">
                <span style="color:${echartsTheme.tooltipSubText};">D1 (10. percentyl)</span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.d1)}</span>
              </div>`
            );
          }
          lines.push(
            `<div style="display:flex;justify-content:space-between;gap:18px;margin-top:2px;">
              <span style="color:${SEMANTIC_COLORS.Wykonawstwo};font-weight:600;">Mediana (D5)</span>
              <span style="font-weight:700;color:${SEMANTIC_COLORS.Wykonawstwo};font-variant-numeric:tabular-nums;">${formatPln(r.median)}</span>
            </div>`
          );
          if (r.mean !== undefined) {
            lines.push(
              `<div style="display:flex;justify-content:space-between;gap:18px;margin-top:2px;">
                <span style="color:${echartsTheme.tooltipSubText};">Średnia arytmetyczna</span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.mean)}</span>
              </div>`
            );
          }
          if (r.d7 !== undefined) {
            lines.push(
              `<div style="display:flex;justify-content:space-between;gap:18px;margin-top:2px;">
                <span style="color:${echartsTheme.tooltipSubText};">D7 (70. percentyl)</span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.d7)}</span>
              </div>`
            );
          }
          if (r.d9 !== undefined) {
            lines.push(
              `<div style="display:flex;justify-content:space-between;gap:18px;margin-top:2px;">
                <span style="color:${echartsTheme.tooltipSubText};">D9 (90. percentyl)</span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.d9)}</span>
              </div>`
            );
          }
          if (r.d1 === undefined) {
            lines.push(
              `<div style="margin-top:6px;font-size:10.5px;color:${echartsTheme.tooltipSubText};">W źródle JSON dostępna wyłącznie mediana brutto.</div>`
            );
          }
          return lines.join('');
        },
      },
      xAxis: {
        type: 'value',
        min: 4000,
        max: 22000,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k zł`,
        },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: echartsTheme.textPrimary,
          fontSize: 11.5,
          fontWeight: 500,
          lineHeight: 15,
        },
      },
      series: [
        {
          name: 'Zakres D1–D9',
          type: 'custom',
          silent: true,
          tooltip: { show: false },
          renderItem: (_params, api) => {
            const yIdx = api.value(0) as number;
            const d1 = api.value(1) as number;
            const d7 = api.value(2) as number;
            const d9 = api.value(3) as number;
            if (d1 < 0 || d9 < 0) return null;

            const start = api.coord([d1, yIdx]);
            const mid = api.coord([d7, yIdx]);
            const end = api.coord([d9, yIdx]);

            return {
              type: 'group',
              children: [
                {
                  type: 'line',
                  shape: { x1: start[0], y1: start[1], x2: end[0], y2: end[1] },
                  style: {
                    stroke: echartsTheme.isDark ? '#3F3F46' : '#CBD5E1',
                    lineWidth: 4,
                  },
                },
                {
                  type: 'line',
                  shape: { x1: start[0], y1: start[1], x2: mid[0], y2: mid[1] },
                  style: {
                    stroke: echartsTheme.isDark ? '#52525B' : '#94A3B8',
                    lineWidth: 6,
                  },
                },
              ],
            };
          },
          data: rangeData,
          z: 1,
        },
        {
          name: 'D1 (10. pct)',
          type: 'scatter',
          symbolSize: 11,
          itemStyle: {
            color: SEMANTIC_COLORS.neutralBar,
            borderColor: echartsTheme.cardBg,
            borderWidth: 2,
          },
          data: rows.map((r) => (r.d1 !== undefined ? r.d1 : null)),
          z: 3,
        },
        {
          name: 'Mediana (50. pct)',
          type: 'scatter',
          symbolSize: 14,
          itemStyle: {
            color: SEMANTIC_COLORS.Wykonawstwo,
            borderColor: echartsTheme.cardBg,
            borderWidth: 2.2,
          },
          label: {
            show: true,
            position: 'top',
            distance: 9,
            fontSize: 11,
            fontWeight: 700,
            color: echartsTheme.textPrimary,
            formatter: (params: unknown) => {
              const p = params as { value: number };
              return formatPln(p.value);
            },
          },
          data: rows.map((r) => r.median),
          z: 5,
        },
        {
          name: 'D7 (70. pct)',
          type: 'scatter',
          symbolSize: 11,
          itemStyle: {
            color: SEMANTIC_COLORS.Projektowanie,
            borderColor: echartsTheme.cardBg,
            borderWidth: 2,
          },
          data: rows.map((r) => (r.d7 !== undefined ? r.d7 : null)),
          z: 3,
        },
        {
          name: 'D9 (90. pct)',
          type: 'scatter',
          symbolSize: 11,
          itemStyle: {
            color: SEMANTIC_COLORS.PIIB,
            borderColor: echartsTheme.cardBg,
            borderWidth: 2,
          },
          label: {
            show: true,
            position: 'bottom',
            distance: 8,
            fontSize: 10,
            color: echartsTheme.textSecondary,
            formatter: (params: unknown) => {
              const p = params as { value: number | null };
              return p.value ? `D9: ${formatInt(p.value)} zł` : '';
            },
          },
          data: rows.map((r) => (r.d9 !== undefined ? r.d9 : null)),
          z: 3,
        },
      ],
    };
  }, [macro.gus_bsw_2024_10, echartsTheme]);

  // Chart 2: GUS PKD 2025 medians + ELA reference line
  const pkdOption = useMemo<EChartsOption>(() => {
    const rows = macro.gus_pkd2025_2026_06_medians;
    const ela = macro.ela_graduates_budownictwo_1st_deg_median_gross;
    const labels = rows.map((r) => `PKD ${r.pkd}\n${r.name.replace(' (śr. 7656 zł)', '')}`);

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 320,
      grid: {
        top: 46,
        right: 26,
        bottom: 54,
        left: 60,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: echartsTheme.tooltipBg,
        borderColor: echartsTheme.tooltipBorder,
        borderWidth: 1,
        textStyle: {
          color: echartsTheme.tooltipText,
          fontSize: 12,
          fontFamily: 'Inter, sans-serif',
        },
        formatter: (params: unknown) => {
          const list = (Array.isArray(params) ? params : [params]) as Array<{
            dataIndex?: number;
          }>;
          const r = rows[list[0]?.dataIndex ?? 0];
          if (!r) return '';
          const diffVsEla = r.median - ela;
          return `
            <div style="font-weight:600;margin-bottom:6px;">PKD ${r.pkd} — ${r.name}</div>
            <div style="display:flex;justify-content:space-between;gap:18px;">
              <span style="color:${echartsTheme.tooltipSubText};">Mediana brutto (VI 2026)</span>
              <span style="font-weight:700;font-variant-numeric:tabular-nums;">${formatPln(r.median)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:18px;margin-top:3px;">
              <span style="color:${echartsTheme.tooltipSubText};">vs absolwent ELA (${formatInt(ela)} zł)</span>
              <span style="font-weight:600;color:${diffVsEla >= 0 ? echartsTheme.positive : echartsTheme.negative};font-variant-numeric:tabular-nums;">
                ${diffVsEla >= 0 ? '+' : '−'}${formatInt(Math.abs(diffVsEla))} zł
              </span>
            </div>
          `;
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        axisLabel: {
          color: echartsTheme.textPrimary,
          fontSize: 11.5,
          fontWeight: 500,
          lineHeight: 15,
          margin: 12,
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 9000,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k zł`,
        },
      },
      series: [
        {
          name: 'Mediana brutto (PKD 2025)',
          type: 'bar',
          barMaxWidth: 58,
          data: rows.map((r) => ({
            value: r.median,
            itemStyle: {
              color:
                r.pkd === '42'
                  ? SEMANTIC_COLORS.Wykonawstwo
                  : r.pkd === 'F'
                  ? SEMANTIC_COLORS.Łącznie
                  : SEMANTIC_COLORS.neutralBar,
              borderRadius: [3, 3, 0, 0],
            },
          })),
          label: {
            show: true,
            position: 'insideTop',
            distance: 10,
            fontSize: 11.5,
            fontWeight: 700,
            color: '#FFFFFF',
            formatter: (params: unknown) => {
              const p = params as { value: number };
              return formatPln(p.value);
            },
          },
          markLine: {
            silent: true,
            symbol: ['none', 'none'],
            lineStyle: {
              color: SEMANTIC_COLORS.PIIB,
              width: 2.2,
              type: 'dashed',
            },
            label: {
              show: true,
              position: 'insideEndTop',
              rotate: 0,
              formatter: `ELA absolwenci Budownictwo I st.: ${formatPln(ela)} brutto`,
              color: SEMANTIC_COLORS.PIIB,
              backgroundColor: echartsTheme.cardBg,
              borderColor: 'rgba(16, 185, 129, 0.45)',
              borderWidth: 1,
              borderRadius: 4,
              padding: [3, 8],
              fontSize: 11,
              fontWeight: 600,
              distance: [0, 8],
            },
            data: [{ yAxis: ela }],
          },
        },
      ],
    };
  }, [macro, echartsTheme]);

  return (
    <div className="space-y-6 pb-12">
      {/* Prominent BRUTTO Warning Banner */}
      <div className="rounded-lg border border-[#F59E0B]/50 bg-[#FFFBEB] p-4 dark:border-[#F59E0B]/40 dark:bg-[#F59E0B]/10">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
          <div>
            <div className="text-xs font-bold tracking-wide text-[#92400E] uppercase dark:text-[#FCD34D]">
              DANE REJESTROWE BRUTTO (UoP) — NIE PORÓWNYWAĆ 1:1 Z NETTO
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#78350F] dark:text-[#FDE68A]">
              {salaries.metadata.warning_units}
            </p>
          </div>
        </div>
      </div>

      {/* Header */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#B45309] dark:text-[#FBBF24]">
            BRUTTO [zł / mies.] · UoP
          </span>
          <span className="text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Oficjalne rejestry publiczne GUS &amp; ELA (ZUS)
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-[26px]">
          Benchmark GUS &amp; ELA
        </h1>
        <p className="max-w-3xl text-sm text-zinc-600 dark:text-[#A1A1AA]">
          Punkt odniesienia z administracyjnych rejestrów wynagrodzeń na umowach o pracę — obejmuje również stanowiska niekierownicze i inne zawody w gospodarce.
        </p>
      </section>

      {/* Chart 1: GUS BSW Dumbbell */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#3B82F6]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
              Wykres 1 · GUS BSW X 2024 (pub. 2026-02-10) · BRUTTO [zł]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            Rozkład decyli GUS BSW X 2024 (D1 — Mediana — D7 — D9)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Grupy zawodowe KZiS: 215 (elektrotechnologia), 214 (inżynierowie, m.in. 2142 budownictwo), 216 (architekci, geodeci, projektanci) oraz ogół zawodów w Polsce.
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <EChartWrapper option={bswOption} height={350} />
        </div>
        <p className="mt-2.5 text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
          Dla grupy 214 średnia arytmetyczna wynosi <strong className="text-[#0F172A] dark:text-[#F4F4F5]">10 918 zł brutto</strong> (vs mediana 9 728 zł). Dla grup 216 i ALL w zestawie źródłowym opublikowano wyłącznie medianę.
        </p>
      </section>

      {/* Chart 2: GUS PKD 2025 + ELA reference */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#8B5CF6]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
              Wykres 2 · GUS VI 2026 (PKD 2025) &amp; ELA (ZUS) · BRUTTO [zł]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            Działy budownictwa — mediana brutto vs start absolwentów ELA
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Porównanie mediany wynagrodzeń wszystkich zatrudnionych (łącznie z pracownikami fizycznymi) w działach PKD 41, 42, 43 i sekcji F z medianą zarobków absolwentów Budownictwa I st. (roczniki 2023–2024).
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <EChartWrapper option={pkdOption} height={330} />
        </div>
        <p className="mt-2.5 text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
          Uwaga: dla sekcji <strong className="text-[#0F172A] dark:text-[#F4F4F5]">PKD F (Budownictwo ogółem)</strong> średnia wynosi 7 656 zł brutto przy medianie 5 306 zł brutto.
        </p>
      </section>
    </div>
  );
}
