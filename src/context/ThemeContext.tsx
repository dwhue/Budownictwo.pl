import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { SpecRole } from '../types/salary';

export type ThemeMode = 'light' | 'dark';

export const SEMANTIC_COLORS = {
  Wykonawstwo: '#3B82F6',
  Projektowanie: '#F59E0B',
  PIIB: '#10B981',
  Łącznie: '#8B5CF6',
  compareAlt: '#06B6D4',
  compareAltWarm: '#A855F7',
  userMarker: '#EF4444',
  neutralBar: '#71717A',
} as const;

export function getRoleColor(role: SpecRole): string {
  if (role === 'Wykonawstwo') return SEMANTIC_COLORS.Wykonawstwo;
  if (role === 'Projektowanie') return SEMANTIC_COLORS.Projektowanie;
  return SEMANTIC_COLORS.Łącznie;
}

/**
 * Distinct secondary color when comparing two specializations so lines/bars never blend.
 */
export function getCompareColor(primaryRole: SpecRole, compareRole: SpecRole): string {
  if (compareRole !== primaryRole) {
    return getRoleColor(compareRole);
  }
  return primaryRole === 'Wykonawstwo'
    ? SEMANTIC_COLORS.compareAlt
    : SEMANTIC_COLORS.compareAltWarm;
}

export interface EChartsThemeTokens {
  isDark: boolean;
  backgroundColor: string;
  cardBg: string;
  subPanelBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  axisLine: string;
  splitLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipSubText: string;
  barInactiveAlpha: number;
  barBorder: string;
  markerBg: string;
  userLine: string;
  positive: string;
  negative: string;
  neutralSeries: string;
}

const LIGHT_ECHARTS_THEME: EChartsThemeTokens = {
  isDark: false,
  backgroundColor: 'transparent',
  cardBg: '#FFFFFF',
  subPanelBg: '#F4F4F5',
  textPrimary: '#0F172A',
  textSecondary: '#52525B',
  textMuted: '#71717A',
  axisLine: '#D4D4D8',
  splitLine: '#E4E4E7',
  tooltipBg: 'rgba(255, 255, 255, 0.98)',
  tooltipBorder: '#E4E4E7',
  tooltipText: '#0F172A',
  tooltipSubText: '#52525B',
  barInactiveAlpha: 0.28,
  barBorder: '#FFFFFF',
  markerBg: '#0F172A',
  userLine: '#DC2626',
  positive: '#059669',
  negative: '#DC2626',
  neutralSeries: '#94A3B8',
};

const DARK_ECHARTS_THEME: EChartsThemeTokens = {
  isDark: true,
  backgroundColor: 'transparent',
  cardBg: '#121215',
  subPanelBg: '#18181B',
  textPrimary: '#F4F4F5',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  axisLine: '#3F3F46',
  splitLine: '#27272A',
  tooltipBg: 'rgba(18, 18, 21, 0.98)',
  tooltipBorder: '#27272A',
  tooltipText: '#F4F4F5',
  tooltipSubText: '#A1A1AA',
  barInactiveAlpha: 0.34,
  barBorder: '#121215',
  markerBg: '#F4F4F5',
  userLine: '#F87171',
  positive: '#34D399',
  negative: '#F87171',
  neutralSeries: '#71717A',
};

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  echartsTheme: EChartsThemeTokens;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: (mode) => setThemeState(mode),
      toggleTheme: () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
      echartsTheme: theme === 'dark' ? DARK_ECHARTS_THEME : LIGHT_ECHARTS_THEME,
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
