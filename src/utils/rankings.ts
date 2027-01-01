import type { Specialization } from '../types/salary';

export interface DetectedYear {
  year: number;
  key: string;
  isEstimated: boolean;
  label: string;
  longLabel: string;
}

export interface YearSpecEntry {
  spec: Specialization;
  value: number | null;
  rank: number | null;
  rankDelta: number | null;
  isNewInYear: boolean;
  vsMarketPct: number | null;
  yoyPct: number | null;
}

export interface YearRankingSnapshot {
  yearMeta: DetectedYear;
  marketMean: number | null;
  activeCount: number;
  rankedEntries: YearSpecEntry[];
  missingEntries: YearSpecEntry[];
}

export type StabilityLabel = 'Wysoka' | 'Średnia' | 'Zmienna' | 'Za mało lat';

export interface SpecMultiYearSummary {
  spec: Specialization;
  yearsCount: number;
  avgRank: number | null;
  minRank: number | null;
  maxRank: number | null;
  avgVsMarketPct: number | null;
  stabilitySd: number | null;
  stabilityLabel: StabilityLabel;
  ranksByYear: Record<string, number | null>;
  valuesByYear: Record<string, number | null>;
  vsMarketByYear: Record<string, number | null>;
}

export interface MultiYearRankingResult {
  years: DetectedYear[];
  byYear: Record<string, YearRankingSnapshot>;
  summaries: SpecMultiYearSummary[];
  maxRankAcrossYears: number;
}

const YEAR_KEY_REGEX = /^(\d{4})(_est)?$/;

/**
 * Dynamically detects all year keys from `series_all_mean` across all records,
 * normalizes keys like `"2023_est"`, and sorts them chronologically.
 * Adding `"2026"` or `"2026_est"` to the JSON automatically expands the output.
 */
export function detectSeriesYears(specs: Specialization[]): DetectedYear[] {
  const keyMap = new Map<string, DetectedYear>();

  for (const spec of specs) {
    for (const key of Object.keys(spec.series_all_mean ?? {})) {
      if (keyMap.has(key)) continue;
      const match = key.match(YEAR_KEY_REGEX);
      if (!match) continue;
      const year = Number(match[1]);
      const isEstimated = Boolean(match[2]);
      keyMap.set(key, {
        year,
        key,
        isEstimated,
        label: isEstimated ? `${year}*` : `${year}`,
        longLabel: isEstimated ? `${year} (szac.)` : `${year}`,
      });
    }
  }

  return [...keyMap.values()].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.isEstimated === b.isEstimated) return 0;
    return a.isEstimated ? 1 : -1;
  });
}

function classifyStability(sd: number | null, yearsCount: number): StabilityLabel {
  if (yearsCount < 2 || sd === null) return 'Za mało lat';
  if (sd < 3.5) return 'Wysoka';
  if (sd <= 6.0) return 'Średnia';
  return 'Zmienna';
}

function sampleStdDev(values: number[]): number | null {
  const n = values.length;
  if (n < 2) return null;
  const mean = values.reduce((acc, v) => acc + v, 0) / n;
  const sumSq = values.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  return Math.sqrt(sumSq / (n - 1));
}

export function computeMultiYearRankings(
  specs: Specialization[],
  hideLowSample: boolean
): MultiYearRankingResult {
  const filteredSpecs = hideLowSample ? specs.filter((s) => !s.low_sample) : specs;
  const years = detectSeriesYears(filteredSpecs);

  const byYear: Record<string, YearRankingSnapshot> = {};
  const prevRanks = new Map<string, number>();
  const prevValues = new Map<string, number>();
  let maxRankAcrossYears = 1;

  // Per-spec accumulators
  const ranksBySpec = new Map<string, Record<string, number | null>>();
  const valuesBySpec = new Map<string, Record<string, number | null>>();
  const vsMarketBySpec = new Map<string, Record<string, number | null>>();
  for (const s of filteredSpecs) {
    ranksBySpec.set(s.code, {});
    valuesBySpec.set(s.code, {});
    vsMarketBySpec.set(s.code, {});
  }

  for (let yIdx = 0; yIdx < years.length; yIdx++) {
    const yearMeta = years[yIdx];
    const withData: Array<{ spec: Specialization; value: number }> = [];
    const withoutData: Specialization[] = [];

    for (const spec of filteredSpecs) {
      const val = spec.series_all_mean?.[yearMeta.key] ?? null;
      if (typeof val === 'number' && Number.isFinite(val)) {
        withData.push({ spec, value: val });
      } else {
        withoutData.push(spec);
      }
    }

    const activeCount = withData.length;
    const marketMean =
      activeCount > 0
        ? withData.reduce((acc, item) => acc + item.value, 0) / activeCount
        : null;

    if (activeCount > maxRankAcrossYears) {
      maxRankAcrossYears = activeCount;
    }

    // Sort descending by value, tie-break by code
    withData.sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.spec.code.localeCompare(b.spec.code, 'pl');
    });

    const rankedEntries: YearSpecEntry[] = [];
    const currentRanks = new Map<string, number>();
    const currentValues = new Map<string, number>();

    let lastValue: number | null = null;
    let lastRank = 0;

    withData.forEach(({ spec, value }, idx) => {
      const rank = lastValue !== null && value === lastValue ? lastRank : idx + 1;
      lastValue = value;
      lastRank = rank;

      const prevRank = prevRanks.get(spec.code);
      const prevVal = prevValues.get(spec.code);
      const hasPrevYear = yIdx > 0;
      const isNewInYear = hasPrevYear && prevRank === undefined;
      const rankDelta = prevRank !== undefined ? prevRank - rank : null;
      const vsMarketPct =
        marketMean !== null && marketMean > 0 ? ((value / marketMean) - 1) * 100 : null;
      const yoyPct =
        prevVal !== undefined && prevVal > 0 ? ((value - prevVal) / prevVal) * 100 : null;

      currentRanks.set(spec.code, rank);
      currentValues.set(spec.code, value);

      ranksBySpec.get(spec.code)![yearMeta.key] = rank;
      valuesBySpec.get(spec.code)![yearMeta.key] = value;
      vsMarketBySpec.get(spec.code)![yearMeta.key] = vsMarketPct;

      rankedEntries.push({
        spec,
        value,
        rank,
        rankDelta,
        isNewInYear,
        vsMarketPct,
        yoyPct,
      });
    });

    const missingEntries: YearSpecEntry[] = withoutData
      .sort((a, b) => a.name.localeCompare(b.name, 'pl'))
      .map((spec) => {
        ranksBySpec.get(spec.code)![yearMeta.key] = null;
        valuesBySpec.get(spec.code)![yearMeta.key] = null;
        vsMarketBySpec.get(spec.code)![yearMeta.key] = null;
        return {
          spec,
          value: null,
          rank: null,
          rankDelta: null,
          isNewInYear: false,
          vsMarketPct: null,
          yoyPct: null,
        };
      });

    byYear[yearMeta.key] = {
      yearMeta,
      marketMean,
      activeCount,
      rankedEntries,
      missingEntries,
    };

    // Update previous-year maps for the next iteration (strictly previous year)
    prevRanks.clear();
    prevValues.clear();
    for (const [code, r] of currentRanks) prevRanks.set(code, r);
    for (const [code, v] of currentValues) prevValues.set(code, v);
  }

  const summaries: SpecMultiYearSummary[] = filteredSpecs.map((spec) => {
    const rMap = ranksBySpec.get(spec.code) ?? {};
    const vMap = valuesBySpec.get(spec.code) ?? {};
    const vmMap = vsMarketBySpec.get(spec.code) ?? {};

    const validRanks = Object.values(rMap).filter((x): x is number => x !== null);
    const validVsMarket = Object.values(vmMap).filter((x): x is number => x !== null);
    const yearsCount = validRanks.length;

    const avgRank =
      yearsCount > 0 ? validRanks.reduce((a, b) => a + b, 0) / yearsCount : null;
    const minRank = yearsCount > 0 ? Math.min(...validRanks) : null;
    const maxRank = yearsCount > 0 ? Math.max(...validRanks) : null;
    const avgVsMarketPct =
      validVsMarket.length > 0
        ? validVsMarket.reduce((a, b) => a + b, 0) / validVsMarket.length
        : null;
    const stabilitySd = sampleStdDev(validVsMarket);
    const stabilityLabel = classifyStability(stabilitySd, yearsCount);

    return {
      spec,
      yearsCount,
      avgRank,
      minRank,
      maxRank,
      avgVsMarketPct,
      stabilitySd,
      stabilityLabel,
      ranksByYear: rMap,
      valuesByYear: vMap,
      vsMarketByYear: vmMap,
    };
  });

  summaries.sort((a, b) => {
    if (a.avgRank === null && b.avgRank === null) {
      return a.spec.code.localeCompare(b.spec.code, 'pl');
    }
    if (a.avgRank === null) return 1;
    if (b.avgRank === null) return -1;
    if (a.avgRank !== b.avgRank) return a.avgRank - b.avgRank;
    return (b.avgVsMarketPct ?? -Infinity) - (a.avgVsMarketPct ?? -Infinity);
  });

  return {
    years,
    byYear,
    summaries,
    maxRankAcrossYears,
  };
}
