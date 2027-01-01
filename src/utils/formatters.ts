const NBSP = '\u00A0';

export function formatInt(value: number): string {
  const rounded = Math.round(value);
  return rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

export function formatPln(value: number): string {
  return `${formatInt(value)}${NBSP}zł`;
}

export function formatSignedPln(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return `0${NBSP}zł`;
  const sign = rounded > 0 ? '+' : '−';
  return `${sign}${formatInt(Math.abs(rounded))}${NBSP}zł`;
}

export function formatPct(value: number, digits = 1): string {
  return `${value.toFixed(digits).replace('.', ',')}%`;
}

export function formatSignedPct(value: number, digits = 1): string {
  const fixed = Math.abs(value).toFixed(digits).replace('.', ',');
  if (value > 0) return `+${fixed}%`;
  if (value < 0) return `−${fixed}%`;
  return `0${digits > 0 ? `,${'0'.repeat(digits)}` : ''}%`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
