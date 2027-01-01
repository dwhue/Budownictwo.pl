export type ExperienceKey = '<1' | '1-2' | '2-5' | '5-10' | '10-20' | '20+';

export const EXPERIENCE_ORDER: readonly ExperienceKey[] = [
  '<1',
  '1-2',
  '2-5',
  '5-10',
  '10-20',
  '20+',
] as const;

export const EXPERIENCE_LABELS: Record<ExperienceKey, string> = {
  '<1': '<1 rok',
  '1-2': '1–2 lata',
  '2-5': '2–5 lat',
  '5-10': '5–10 lat',
  '10-20': '10–20 lat',
  '20+': '20+ lat',
};

export type SeriesYearKey = '2020' | '2021' | '2022' | '2023_est' | '2024_est' | '2025';

export const SERIES_YEARS: readonly SeriesYearKey[] = [
  '2020',
  '2021',
  '2022',
  '2023_est',
  '2024_est',
  '2025',
] as const;

export const SERIES_YEAR_LABELS: Record<SeriesYearKey, string> = {
  '2020': '2020',
  '2021': '2021',
  '2022': '2022',
  '2023_est': '2023 (szac.)',
  '2024_est': '2024 (szac.)',
  '2025': '2025',
};

export type SpecRole = 'Wykonawstwo' | 'Projektowanie' | 'Łącznie';

export interface PiibLicensedInfo {
  n_2025?: number;
  low_sample?: boolean;
  y2023: number | null;
  y2025: number | null;
  implied_unlicensed_2025?: number;
  exp_2025?: Partial<Record<ExperienceKey, number | null>>;
}

export interface Specialization {
  code: string;
  name: string;
  domain: string;
  role: SpecRole;
  n_2025: number | null;
  n_2024?: number;
  low_sample: boolean;
  series_all_mean: Record<SeriesYearKey, number | null>;
  series_note?: string;
  yoy_2025_tab15_pct?: number;
  exp_2025_all?: Record<ExperienceKey, number | null>;
  exp_2024_all?: Record<ExperienceKey, number | null>;
  prob_10_20_2025?: {
    ge11k: number;
    ge15k: number;
    gt20k: number;
  };
  piib_licensed: PiibLicensedInfo;
  note?: string;
}

export interface SalariesMetadata {
  version: string;
  warning_units: string;
  piib_subset_note: string;
  audit_corrections: string[];
  sources: string[];
}

export interface Overall2025Net {
  all_engineers: {
    n: number;
    mean: number;
    women_mean: number;
    men_mean: number;
  };
  licensed_piib: {
    n: number;
    mean: number;
    women_mean: number;
    men_mean: number;
  };
  implied_unlicensed: {
    n: number;
    mean: number;
  };
  working_time_all: Array<{
    mode: string;
    share_pct: number;
    mean_2025: number;
    piib_2025: number;
  }>;
  city_size_all_audited: Array<{
    band: string;
    y2024: number;
    y2025: number;
    yoy_correct_pct: number;
    piib_2025: number;
  }>;
}

export interface GusBswEntry {
  code: string;
  name: string;
  mean?: number;
  median: number;
  d1?: number;
  d7?: number;
  d9?: number;
}

export interface GusPkdEntry {
  pkd: string;
  name: string;
  median: number;
}

export interface MacroOfficialGross {
  gus_bsw_2024_10: GusBswEntry[];
  gus_pkd2025_2026_06_medians: GusPkdEntry[];
  ela_graduates_budownictwo_1st_deg_median_gross: number;
}

export interface SalariesDataset {
  metadata: SalariesMetadata;
  specializations_unified_net_pln: Specialization[];
  overall_2025_net_pln: Overall2025Net;
  macro_official_gross_pln: MacroOfficialGross;
}

export interface DistributionsDataset {
  brackets: string[];
  midpoints_pln: number[];
  source: string;
  notes: string[];
  by_spec: Record<string, Record<ExperienceKey, number[] | null>>;
}

export type TabId = 'specializations' | 'factors' | 'macro' | 'methodology';
