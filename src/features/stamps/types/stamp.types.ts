export type StampShape = 'circle' | 'rectangle' | 'oval' | 'none';

export const STAMP_SHAPE_LABELS: Record<StampShape, string> = {
  circle: 'Bulat',
  rectangle: 'Persegi Panjang',
  oval: 'Oval',
  none: 'Tanpa Bingkai',
};

export type StampInkColor = '#9E0B0F' | '#1D4ED8' | '#1F2937';

export const STAMP_FONT_SIZE_MIN = 6;
export const STAMP_FONT_SIZE_MAX = 32;

export const DEFAULT_STAMP_FONT_SIZES = {
  nameFontSize: 12,
  organizationFontSize: 9,
  subtitleFontSize: 9,
} as const;

export function clampStampFontSize(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(STAMP_FONT_SIZE_MIN, Math.min(STAMP_FONT_SIZE_MAX, Math.round(value)));
}

export function formatStampDynamicDate(raw?: string): string {
  const clean = (raw ?? '').trim();
  if (!clean) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return clean;
  const [, year, month, day] = match;
  return `${day}-${month}-${year.slice(-2)}`;
}

export interface StampLineFonts {
  nameFontFamily: string;
  organizationFontFamily: string;
  subtitleFontFamily: string;
  nameFontSize: number;
  organizationFontSize: number;
  subtitleFontSize: number;
}

export interface StampTemplate extends StampLineFonts {
  id: string;
  code: string;
  name: string;
  organizationLine: string;
  subtitleLine: string;
  shape: StampShape;
  inkColor: StampInkColor;
  active: boolean;
  allowDynamicText: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStampPayload extends StampLineFonts {
  name: string;
  organizationLine: string;
  subtitleLine: string;
  shape: StampShape;
  inkColor: StampInkColor;
  allowDynamicText: boolean;
}
