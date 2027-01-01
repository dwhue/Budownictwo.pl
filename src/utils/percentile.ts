export interface BracketBound {
  low: number;
  high: number;
  label: string;
}

export const BRACKET_BOUNDS: readonly BracketBound[] = [
  { low: 0, high: 2000, label: '<2k' },
  { low: 2000, high: 3500, label: '2-3.5k' },
  { low: 3500, high: 5000, label: '3.5-5k' },
  { low: 5000, high: 6500, label: '5-6.5k' },
  { low: 6500, high: 8000, label: '6.5-8k' },
  { low: 8000, high: 9500, label: '8-9.5k' },
  { low: 9500, high: 11000, label: '9.5-11k' },
  { low: 11000, high: 15000, label: '11-15k' },
  { low: 15000, high: 20000, label: '15-20k' },
  { low: 20000, high: Infinity, label: '>20k' },
] as const;

export interface PercentileResult {
  /** Normalized percentile in [0, 100]. For >20k this is the lower bound (all lower brackets). */
  percentile: number;
  /** Index of the bracket containing the user salary (0..9). */
  bracketIndex: number;
  /** Human-readable bracket label from brackets array. */
  bracketLabel: string;
  /** Percentage share of the bracket containing the user salary. */
  bracketSharePct: number;
  /** True when user salary falls into the open-ended >20k bracket. */
  isOpenTopBracket: boolean;
  /** Share of respondents in the >20k bracket (normalized to total). */
  topBracketSharePct: number;
  /** Percentage of respondents in strictly lower brackets (normalized). */
  lowerBracketsSharePct: number;
  /** Raw sum of percentages in the source distribution (for audit note if ≠100%). */
  rawTotalPct: number;
}

export function getBracketIndex(salaryPln: number): number {
  if (salaryPln < 2000) return 0;
  for (let i = 1; i < BRACKET_BOUNDS.length - 1; i++) {
    const { low, high } = BRACKET_BOUNDS[i];
    if (salaryPln >= low && salaryPln < high) {
      return i;
    }
  }
  return BRACKET_BOUNDS.length - 1;
}

export function calculatePercentile(salaryPln: number, dist: number[]): PercentileResult {
  const rawTotalPct = dist.reduce((acc, v) => acc + v, 0);
  const total = rawTotalPct > 0 ? rawTotalPct : 100;
  const idx = getBracketIndex(salaryPln);

  let pctBelow = 0;
  for (let i = 0; i < idx; i++) {
    pctBelow += dist[i] ?? 0;
  }

  const currentVal = dist[idx] ?? 0;
  const topVal = dist[dist.length - 1] ?? 0;
  const lowerBracketsSharePct = (pctBelow / total) * 100;
  const topBracketSharePct = (topVal / total) * 100;
  const bracketSharePct = (currentVal / total) * 100;

  if (idx === BRACKET_BOUNDS.length - 1) {
    return {
      percentile: Math.min(100, Math.max(0, lowerBracketsSharePct)),
      bracketIndex: idx,
      bracketLabel: BRACKET_BOUNDS[idx].label,
      bracketSharePct,
      isOpenTopBracket: true,
      topBracketSharePct,
      lowerBracketsSharePct,
      rawTotalPct,
    };
  }

  const { low, high } = BRACKET_BOUNDS[idx];
  const fraction = Math.min(1, Math.max(0, (salaryPln - low) / (high - low)));
  const percentile = Math.min(100, Math.max(0, ((pctBelow + fraction * currentVal) / total) * 100));

  return {
    percentile,
    bracketIndex: idx,
    bracketLabel: BRACKET_BOUNDS[idx].label,
    bracketSharePct,
    isOpenTopBracket: false,
    topBracketSharePct,
    lowerBracketsSharePct,
    rawTotalPct,
  };
}

/**
 * Maps an arbitrary PLN salary onto continuous X coordinates in [-0.5, 9.5]
 * aligned with ECharts category axis where bracket k spans [k - 0.5, k + 0.5].
 */
export function salaryToContinuousX(salaryPln: number): number {
  const clamped = Math.max(0, salaryPln);
  if (clamped < 2000) {
    return -0.5 + (clamped / 2000);
  }
  for (let i = 1; i < BRACKET_BOUNDS.length - 1; i++) {
    const { low, high } = BRACKET_BOUNDS[i];
    if (clamped >= low && clamped < high) {
      return i - 0.5 + (clamped - low) / (high - low);
    }
  }
  // Open-ended >20k bracket spans [8.5, 9.5]; map 20000..26000 smoothly across it
  const fraction = Math.min(0.95, Math.max(0, (clamped - 20000) / 6000));
  return 8.5 + fraction;
}
