export type StampShape = 'circle' | 'rectangle' | 'oval' | 'none';

export const STAMP_SHAPE_LABELS: Record<StampShape, string> = {
  circle: 'Bulat',
  rectangle: 'Persegi Panjang',
  oval: 'Oval',
  none: 'Tanpa Bingkai',
};

export type StampInkColor = '#9E0B0F' | '#1D4ED8' | '#1F2937';

export interface StampLineFonts {
  nameFontFamily: string;
  organizationFontFamily: string;
  subtitleFontFamily: string;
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
