import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, Clock, MapPin, ShieldCheck, ArrowLeftRight } from 'lucide-react';
import { SEMANTIC_COLORS, useTheme } from '../context/ThemeContext';
import type { SalariesDataset } from '../types/salary';
import {
  formatInt,
  formatPct,
  formatPln,
  formatSignedPct,
  formatSignedPln,
} from '../utils/formatters';
import { EChartWrapper } from '../components/EChartWrapper';

interface FactorsViewProps {
  salaries: SalariesDataset;
}

const EXEC_VS_DESIGN_PAIRS = [
  { domain: 'Kolej', execCode: 'WKO', designCode: 'PKO' },
  { domain: 'Elektryka', execCode: 'WE', designCode: 'PE' },
  { domain: 'Mosty', execCode: 'WM', designCode: 'PM' },
  { domain: 'Kubatura', execCode: 'WK', designCode: 'PK' },
  { domain: 'Drogi', execCode: 'WD', designCode: 'PD' },
  { domain: 'Sanitarne', execCode: 'WS', designCode: 'PS' },
] as const;

const MAIN_SIX_PIIB = ['WK', 'WD', 'WS', 'PD', 'PK', 'PS'] as const;

export function FactorsView({ salaries }: FactorsViewProps) {
  const { echartsTheme } = useTheme();
  const [piibCohortMode, setPiibCohortMode] = useState<'all' | '2-5'>('all');

  const specs = salaries.specializations_unified_net_pln;
  const specMap = useMemo(() => new Map(specs.map((s) => [s.code, s])), [specs]);
  const overall = salaries.overall_2025_net_pln;

  // Chart 1: Wykonawstwo vs Projektowanie (horizontal grouped bars)
  const execVsDesignOption = useMemo<EChartsOption>(() => {
    const rows = EXEC_VS_DESIGN_PAIRS.map((pair) => {
      const exec = specMap.get(pair.execCode)!;
      const des = specMap.get(pair.designCode)!;
      const execVal = exec.series_all_mean['2025'] ?? 0;
      const desVal = des.series_all_mean['2025'] ?? 0;
      const diffPln = execVal - desVal;
      const diffPct = desVal > 0 ? (diffPln / desVal) * 100 : 0;
      return {
        ...pair,
        exec,
        des,
        execVal,
        desVal,
        diffPln,
        diffPct,
        isLowSample: exec.low_sample || des.low_sample,
      };
    }).reverse(); // highest at top in horizontal chart

    const labels = rows.map(
      (r) => `${r.domain}${r.isLowSample ? ' *' : ''}\n(${r.execCode} / ${r.designCode})`
    );

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 320,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 12,
        itemHeight: 10,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
      },
      grid: {
        top: 40,
        right: 145,
        bottom: 28,
        left: 96,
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
          const items = (Array.isArray(params) ? params : [params]) as Array<{
            dataIndex?: number;
          }>;
          const idx = items[0]?.dataIndex ?? 0;
          const r = rows[idx];
          if (!r) return '';
          return `
            <div style="font-weight:600;margin-bottom:6px;">
              ${r.domain} ${r.isLowSample ? `<span style="font-size:10px;color:#F59E0B;margin-left:4px;">(mała próba n&lt;200)</span>` : ''}
            </div>
            <div style="display:flex;justify-content:space-between;gap:18px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Wykonawstwo};"></span>
                ${r.execCode} (n=${r.exec.n_2025})
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.execVal)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:18px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Projektowanie};"></span>
                ${r.designCode} (n=${r.des.n_2025})
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.desVal)}</span>
            </div>
            <div style="border-top:1px solid ${echartsTheme.tooltipBorder};margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;gap:18px;">
              <span style="color:${echartsTheme.tooltipSubText};">Premia wykonawstwa</span>
              <span style="font-weight:700;color:${SEMANTIC_COLORS.PIIB};font-variant-numeric:tabular-nums;">
                ${formatSignedPln(r.diffPln)} (${formatSignedPct(r.diffPct, 1)})
              </span>
            </div>
          `;
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 12500,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
        },
      },
      yAxis: {
        type: 'category',
        data: labels,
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
          name: 'Wykonawstwo',
          type: 'bar',
          barMaxWidth: 16,
          barGap: '20%',
          itemStyle: {
            color: SEMANTIC_COLORS.Wykonawstwo,
            borderRadius: [0, 3, 3, 0],
          },
          label: {
            show: true,
            position: 'right',
            distance: 6,
            fontSize: 10.5,
            fontWeight: 600,
            color: echartsTheme.textPrimary,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number };
              const r = rows[p.dataIndex];
              return `${formatInt(r.execVal)} zł  (${formatSignedPln(r.diffPln)}, ${formatSignedPct(r.diffPct, 1)})`;
            },
          },
          data: rows.map((r) => Math.round(r.execVal)),
        },
        {
          name: 'Projektowanie',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: {
            color: SEMANTIC_COLORS.Projektowanie,
            borderRadius: [0, 3, 3, 0],
          },
          label: {
            show: true,
            position: 'right',
            distance: 6,
            fontSize: 10.5,
            color: echartsTheme.textSecondary,
            formatter: (params: unknown) => {
              const p = params as { value: number };
              return `${formatInt(p.value)} zł`;
            },
          },
          data: rows.map((r) => Math.round(r.desVal)),
        },
      ],
    };
  }, [specMap, echartsTheme]);

  // Chart 2: Premia za uprawnienia budowlane (2025)
  const piibPremiumOption = useMemo<EChartsOption>(() => {
    const items = MAIN_SIX_PIIB.map((code) => specMap.get(code)!);
    const categories = items.map((s) =>
      s.piib_licensed.low_sample ? `${s.code} *` : s.code
    );

    if (piibCohortMode === '2-5') {
      const piib25 = items.map((s) => s.piib_licensed.exp_2025?.['2-5'] ?? 0);
      const all25 = items.map((s) => s.exp_2025_all?.['2-5'] ?? 0);

      return {
        backgroundColor: echartsTheme.backgroundColor,
        animationDuration: 300,
        legend: {
          top: 6,
          right: 12,
          itemWidth: 12,
          itemHeight: 10,
          textStyle: {
            color: echartsTheme.textSecondary,
            fontSize: 11.5,
            fontFamily: 'Inter, sans-serif',
          },
        },
        grid: {
          top: 46,
          right: 20,
          bottom: 36,
          left: 56,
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
            const i = list[0]?.dataIndex ?? 0;
            const spec = items[i];
            const pVal = piib25[i];
            const aVal = all25[i];
            const diff = pVal - aVal;
            const pct = aVal > 0 ? (diff / aVal) * 100 : 0;
            return `
              <div style="font-weight:600;margin-bottom:6px;">
                ${spec.code} — ${spec.name} (staż 2–5 lat)
              </div>
              <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
                <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                  <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.PIIB};"></span>
                  Uprawnieni PIIB (2–5 lat)
                </span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(pVal)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
                <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                  <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Wykonawstwo};"></span>
                  Ogół Builder (2–5 lat)
                </span>
                <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(aVal)}</span>
              </div>
              <div style="border-top:1px solid ${echartsTheme.tooltipBorder};margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;gap:16px;">
                <span style="color:${echartsTheme.tooltipSubText};">Skok vs ogół (2–5 lat)</span>
                <span style="font-weight:700;color:${SEMANTIC_COLORS.PIIB};font-variant-numeric:tabular-nums;">
                  ${formatSignedPln(diff)} (${formatSignedPct(pct, 1)})
                </span>
              </div>
              ${spec.piib_licensed.low_sample ? `<div style="margin-top:5px;font-size:10.5px;color:#F59E0B;">Uwaga: podpróba PIIB n=${spec.piib_licensed.n_2025} (&lt;200)</div>` : ''}
            `;
          },
        },
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: echartsTheme.axisLine } },
          axisTick: { show: false },
          axisLabel: { color: echartsTheme.textPrimary, fontSize: 11.5, fontWeight: 600 },
        },
        yAxis: {
          type: 'value',
          min: 5000,
          max: 10500,
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
          axisLabel: {
            color: echartsTheme.textSecondary,
            fontSize: 11,
            formatter: (v: number) => `${(v / 1000).toFixed(1).replace('.', ',')}k`,
          },
        },
        series: [
          {
            name: 'Uprawnieni PIIB (2–5 lat)',
            type: 'bar',
            barMaxWidth: 28,
            itemStyle: { color: SEMANTIC_COLORS.PIIB, borderRadius: [3, 3, 0, 0] },
            label: {
              show: true,
              position: 'top',
              fontSize: 10,
              fontWeight: 600,
              color: SEMANTIC_COLORS.PIIB,
              formatter: (params: unknown) => {
                const p = params as { dataIndex: number };
                const diff = piib25[p.dataIndex] - all25[p.dataIndex];
                const pct = all25[p.dataIndex] > 0 ? (diff / all25[p.dataIndex]) * 100 : 0;
                return `${formatSignedPct(pct, 1)}\n(${formatSignedPln(diff)})`;
              },
              lineHeight: 13,
            },
            data: piib25.map((v) => Math.round(v)),
          },
          {
            name: 'Ogół Builder (2–5 lat)',
            type: 'bar',
            barMaxWidth: 28,
            itemStyle: { color: SEMANTIC_COLORS.Wykonawstwo, borderRadius: [3, 3, 0, 0] },
            data: all25.map((v) => Math.round(v)),
          },
        ],
      };
    }

    // Default mode: all experience levels (PIIB vs All vs Implied Unlicensed)
    const piibAll = items.map((s) => s.piib_licensed.y2025 ?? 0);
    const builderAll = items.map((s) => s.series_all_mean['2025'] ?? 0);
    const unlicAll = items.map((s) => s.piib_licensed.implied_unlicensed_2025 ?? 0);

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 300,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 12,
        itemHeight: 10,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
      },
      grid: {
        top: 46,
        right: 20,
        bottom: 36,
        left: 56,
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
          const i = list[0]?.dataIndex ?? 0;
          const spec = items[i];
          const pVal = piibAll[i];
          const bVal = builderAll[i];
          const uVal = unlicAll[i];
          const diff = pVal - uVal;
          const pct = uVal > 0 ? (diff / uVal) * 100 : 0;
          return `
            <div style="font-weight:600;margin-bottom:6px;">${spec.code} — ${spec.name}</div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.PIIB};"></span>
                Uprawnieni PIIB (n=${spec.piib_licensed.n_2025})
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(pVal)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Wykonawstwo};"></span>
                Ogół Builder (n=${spec.n_2025})
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(bVal)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.neutralBar};"></span>
                Implikowani bez upr.
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(uVal)}</span>
            </div>
            <div style="border-top:1px solid ${echartsTheme.tooltipBorder};margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;gap:16px;">
              <span style="color:${echartsTheme.tooltipSubText};">Premia PIIB vs bez upr.</span>
              <span style="font-weight:700;color:${SEMANTIC_COLORS.PIIB};font-variant-numeric:tabular-nums;">
                ${formatSignedPln(diff)} (${formatSignedPct(pct, 1)})
              </span>
            </div>
            ${spec.piib_licensed.low_sample ? `<div style="margin-top:5px;font-size:10.5px;color:#F59E0B;">Uwaga: podpróba PIIB n=${spec.piib_licensed.n_2025} (&lt;200)</div>` : ''}
          `;
        },
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: echartsTheme.axisLine } },
        axisTick: { show: false },
        axisLabel: { color: echartsTheme.textPrimary, fontSize: 11.5, fontWeight: 600 },
      },
      yAxis: {
        type: 'value',
        min: 5000,
        max: 12000,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
        },
      },
      series: [
        {
          name: 'Uprawnieni (PIIB)',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: SEMANTIC_COLORS.PIIB, borderRadius: [3, 3, 0, 0] },
          data: piibAll.map((v) => Math.round(v)),
        },
        {
          name: 'Ogół (Builder)',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: SEMANTIC_COLORS.Wykonawstwo, borderRadius: [3, 3, 0, 0] },
          data: builderAll.map((v) => Math.round(v)),
        },
        {
          name: 'Implikowani bez uprawnień',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: SEMANTIC_COLORS.neutralBar, borderRadius: [3, 3, 0, 0] },
          data: unlicAll.map((v) => Math.round(v)),
        },
      ],
    };
  }, [specMap, piibCohortMode, echartsTheme]);

  // Chart 3: Working time & delegations
  const workingTimeOption = useMemo<EChartsOption>(() => {
    const rows = overall.working_time_all;
    const labels = rows.map((r) => r.mode);

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 300,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 12,
        itemHeight: 10,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
      },
      grid: {
        top: 44,
        right: 18,
        bottom: 66,
        left: 56,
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
          const diff = r.piib_2025 - r.mean_2025;
          return `
            <div style="font-weight:600;margin-bottom:4px;">${r.mode}</div>
            <div style="font-size:11px;color:${echartsTheme.tooltipSubText};margin-bottom:6px;">
              Udział w próbie: <strong style="color:${echartsTheme.tooltipText};font-variant-numeric:tabular-nums;">${formatPct(r.share_pct, 2)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:2px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Wykonawstwo};"></span>
                Ogół 2025
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.mean_2025)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:2px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.PIIB};"></span>
                Uprawnieni PIIB
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.piib_2025)}</span>
            </div>
            <div style="border-top:1px solid ${echartsTheme.tooltipBorder};margin-top:6px;padding-top:5px;display:flex;justify-content:space-between;gap:16px;font-size:11.5px;">
              <span style="color:${echartsTheme.tooltipSubText};">Premia PIIB</span>
              <span style="font-weight:600;color:${SEMANTIC_COLORS.PIIB};font-variant-numeric:tabular-nums;">${formatSignedPln(diff)}</span>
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
          color: echartsTheme.textSecondary,
          fontSize: 10.5,
          interval: 0,
          rotate: 22,
          margin: 10,
        },
      },
      yAxis: {
        type: 'value',
        min: 6000,
        max: 13500,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
        },
      },
      series: [
        {
          name: 'Ogół 2025',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: SEMANTIC_COLORS.Wykonawstwo, borderRadius: [3, 3, 0, 0] },
          data: rows.map((r) => Math.round(r.mean_2025)),
        },
        {
          name: 'Uprawnieni PIIB 2025',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: SEMANTIC_COLORS.PIIB, borderRadius: [3, 3, 0, 0] },
          data: rows.map((r) => Math.round(r.piib_2025)),
        },
      ],
    };
  }, [overall.working_time_all, echartsTheme]);

  // Chart 4: City size (2024 vs 2025 + YoY audited + PIIB line)
  const citySizeOption = useMemo<EChartsOption>(() => {
    const rows = overall.city_size_all_audited;
    const labels = rows.map((r) => r.band.replace('Warszawa (>1 mln)', 'Warszawa\n(>1 mln)'));

    return {
      backgroundColor: echartsTheme.backgroundColor,
      animationDuration: 300,
      legend: {
        top: 6,
        right: 12,
        itemWidth: 14,
        itemHeight: 9,
        textStyle: {
          color: echartsTheme.textSecondary,
          fontSize: 11.5,
          fontFamily: 'Inter, sans-serif',
        },
      },
      grid: {
        top: 46,
        right: 20,
        bottom: 52,
        left: 56,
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
          const yoyColor =
            r.yoy_correct_pct >= 0 ? echartsTheme.positive : echartsTheme.negative;
          return `
            <div style="font-weight:600;margin-bottom:6px;">${r.band}</div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:2px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${echartsTheme.neutralSeries};"></span>
                Ogół 2024
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.y2024)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:2px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:2px;background:${SEMANTIC_COLORS.Wykonawstwo};"></span>
                Ogół 2025
              </span>
              <span style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPln(r.y2025)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:2px;">
              <span style="color:${echartsTheme.tooltipSubText};">Dynamika r/r (audyt Tab. 17)</span>
              <span style="font-weight:700;color:${yoyColor};font-variant-numeric:tabular-nums;">${formatSignedPct(r.yoy_correct_pct, 2)}</span>
            </div>
            <div style="border-top:1px solid ${echartsTheme.tooltipBorder};margin-top:6px;padding-top:5px;display:flex;justify-content:space-between;gap:16px;">
              <span style="display:flex;align-items:center;gap:6px;color:${echartsTheme.tooltipSubText};">
                <span style="width:8px;height:8px;border-radius:999px;background:${SEMANTIC_COLORS.PIIB};"></span>
                Uprawnieni PIIB 2025
              </span>
              <span style="font-weight:700;color:${SEMANTIC_COLORS.PIIB};font-variant-numeric:tabular-nums;">${formatPln(r.piib_2025)}</span>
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
          color: echartsTheme.textSecondary,
          fontSize: 10.5,
          interval: 0,
          margin: 10,
          lineHeight: 13,
        },
      },
      yAxis: {
        type: 'value',
        min: 7500,
        max: 12500,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: echartsTheme.splitLine, type: 'dashed' } },
        axisLabel: {
          color: echartsTheme.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
        },
      },
      series: [
        {
          name: 'Ogół 2024',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: {
            color: echartsTheme.neutralSeries,
            borderRadius: [3, 3, 0, 0],
            opacity: echartsTheme.isDark ? 0.65 : 0.72,
          },
          data: rows.map((r) => Math.round(r.y2024)),
        },
        {
          name: 'Ogół 2025',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: {
            color: SEMANTIC_COLORS.Wykonawstwo,
            borderRadius: [3, 3, 0, 0],
          },
          label: {
            show: true,
            position: 'top',
            fontSize: 9.5,
            fontWeight: 600,
            distance: 4,
            formatter: (params: unknown) => {
              const p = params as { dataIndex: number };
              const yoy = rows[p.dataIndex].yoy_correct_pct;
              return yoy >= 0 ? `{pos|${formatSignedPct(yoy, 1)}}` : `{neg|${formatSignedPct(yoy, 1)}}`;
            },
            rich: {
              pos: { color: echartsTheme.positive, fontSize: 9.5, fontWeight: 600 },
              neg: { color: echartsTheme.negative, fontSize: 9.5, fontWeight: 600 },
            },
          },
          data: rows.map((r) => Math.round(r.y2025)),
        },
        {
          name: 'Uprawnieni PIIB 2025',
          type: 'line',
          symbol: 'diamond',
          symbolSize: 8,
          lineStyle: { color: SEMANTIC_COLORS.PIIB, width: 2.3 },
          itemStyle: { color: SEMANTIC_COLORS.PIIB },
          z: 5,
          data: rows.map((r) => Math.round(r.piib_2025)),
        },
      ],
    };
  }, [overall.city_size_all_audited, echartsTheme]);

  return (
    <div className="space-y-6 pb-12">
      {/* Page header */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
            NETTO [zł / mies.] · 2025
          </span>
          <span className="text-xs text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            Builder 03/2026 (n=5 012) &amp; PIIB 2026 (n=3 306)
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-[26px]">
          Co robi różnicę w zarobkach inżyniera?
        </h1>
        <p className="max-w-3xl text-sm text-zinc-600 dark:text-[#A1A1AA]">
          Porównanie czterech głównych dźwigni wynagrodzenia netto: rola (wykonawstwo vs projektowanie),
          uprawnienia budowlane PIIB, wymiar czasu pracy i delegacje oraz wielkość miasta.
        </p>
      </section>

      {/* Chart 1: Wykonawstwo vs Projektowanie */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
          <div className="flex flex-wrap items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#3B82F6]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
              Wykres 1 · NETTO [zł]
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
            Wykonawstwo vs Projektowanie (6 par branż, 2025)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
            Etykieta przy słupku wykonawstwa pokazuje dokładną premię w zł i % względem projektowania w tej samej branży.
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <EChartWrapper option={execVsDesignOption} height={370} />
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#A1A1AA]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
          <span>
            Gwiazdka (*) oznacza, że przynajmniej jedna strona pary ma małą próbę (n &lt; 200): Kolej (WKO n=122, PKO n=69), Elektryka (WE n=196, PE n=138), Mosty (WM n=107, PM n=135).
          </span>
        </div>
      </section>

      {/* Chart 2: Premia za uprawnienia budowlane */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215] sm:p-6">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A] lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
                Wykres 2 · NETTO [zł]
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5]">
              Premia za uprawnienia budowlane (2025)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
              {piibCohortMode === 'all'
                ? 'Uprawnieni (PIIB) vs ogół (Builder) vs implikowani bez uprawnień dla 6 głównych branż.'
                : 'Porównanie w kohorcie 2–5 lat stażu (Uprawnieni PIIB vs Ogół Builder) — eliminuje wpływ efektu wieku/stażu.'}
            </p>
          </div>

          <div
            className="inline-flex shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 dark:border-[#27272A] dark:bg-[#18181B]"
            role="group"
            aria-label="Tryb porównania uprawnień PIIB"
          >
            <button
              type="button"
              onClick={() => setPiibCohortMode('all')}
              className={`rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                piibCohortMode === 'all'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm dark:bg-[#121215] dark:text-[#F4F4F5]'
                  : 'text-zinc-500 hover:text-[#0F172A] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
              }`}
            >
              Wszystkie staże 2025
            </button>
            <button
              type="button"
              onClick={() => setPiibCohortMode('2-5')}
              className={`rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                piibCohortMode === '2-5'
                  ? 'bg-[#10B981]/15 text-[#047857] dark:bg-[#10B981]/20 dark:text-[#34D399]'
                  : 'text-zinc-500 hover:text-[#0F172A] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]'
              }`}
            >
              Tylko kohorta 2–5 lat (bez efektu stażu)
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <EChartWrapper option={piibPremiumOption} height={330} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-[#A1A1AA]">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            Gwiazdka (*) oznacza podpróbę PIIB z n &lt; 200: PD (n=125), PS (n=176).
          </span>
          {piibCohortMode === '2-5' && (
            <span>
              W JSON dla kohorty 2–5 lat nie publikowano osobno grupy implikowanych bez uprawnień.
            </span>
          )}
        </div>
      </section>

      {/* Bottom 2-column grid: Chart 3 & Chart 4 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Chart 3: Working Time */}
        <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215]">
          <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#F59E0B]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
                Wykres 3 · NETTO [zł]
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-lg">
              Cena czasu pracy i delegacji (2025)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
              Najedź na słupek, aby zobaczyć udział % danej grupy w próbie.
            </p>
          </div>
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
            <EChartWrapper option={workingTimeOption} height={320} />
          </div>
          <p className="mt-2.5 text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            8–16 bez nadgodzin (<strong className="text-[#0F172A] dark:text-[#F4F4F5]">8 703 zł</strong>, 46,0% próby) vs 7–17 + nadg. + soboty (<strong className="text-[#0F172A] dark:text-[#F4F4F5]">11 485 zł</strong>, +32,0%).
          </p>
        </section>

        {/* Chart 4: City Size */}
        <section className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#121215]">
          <div className="border-b border-[#E2E8F0] pb-3.5 dark:border-[#27272A]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#10B981]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#A1A1AA]">
                Wykres 4 · NETTO [zł] · Audyt Tab. 17
              </span>
            </div>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F4F5] sm:text-lg">
              Wielkość miejscowości (2024 vs 2025 + PIIB)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
              Dynamika r/r przeliczona poprawnie jako (2025−2024)/2024.
            </p>
          </div>
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-2 dark:border-[#27272A] dark:bg-[#09090B]/60">
            <EChartWrapper option={citySizeOption} height={320} />
          </div>
          <p className="mt-2.5 text-[11px] text-zinc-500 tabular-nums dark:text-[#A1A1AA]">
            Warszawa (&gt;1 mln) osiąga <strong className="text-[#0F172A] dark:text-[#F4F4F5]">10 177 zł</strong> ogółem (+4,7% r/r) i <strong className="text-[#059669] dark:text-[#34D399]">11 886 zł</strong> wśród uprawnionych PIIB.
          </p>
        </section>
      </div>
    </div>
  );
}
