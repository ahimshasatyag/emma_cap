import { useEffect } from 'react';
import { cn } from '@/lib/cn';
import { formatFontFamilyCss, loadGoogleFontStylesheet } from '@/lib/googleFonts';
import {
  DEFAULT_STAMP_FONT_SIZES,
  formatStampDynamicDate,
  type StampInkColor,
  type StampShape,
} from '../types/stamp.types';

export interface StampPreviewBoxProps {
  name: string;
  organizationLine: string;
  subtitleLine: string;
  shape: StampShape;
  inkColor: StampInkColor;
  nameFontFamily?: string;
  organizationFontFamily?: string;
  subtitleFontFamily?: string;
  nameFontSize?: number;
  organizationFontSize?: number;
  subtitleFontSize?: number;
  dynamicDatePreview?: string;
  compact?: boolean;
}

export function StampPreviewBox({
  name,
  organizationLine,
  subtitleLine,
  shape,
  inkColor,
  nameFontFamily = 'Inter',
  organizationFontFamily = 'Inter',
  subtitleFontFamily = 'JetBrains Mono',
  nameFontSize = DEFAULT_STAMP_FONT_SIZES.nameFontSize,
  organizationFontSize = DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
  subtitleFontSize = DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
  dynamicDatePreview,
  compact = false,
}: StampPreviewBoxProps) {
  useEffect(() => {
    loadGoogleFontStylesheet(nameFontFamily);
    loadGoogleFontStylesheet(organizationFontFamily);
    loadGoogleFontStylesheet(subtitleFontFamily);
  }, [nameFontFamily, organizationFontFamily, subtitleFontFamily]);

  const isFrameless = shape === 'none';
  const formattedDynamicDate = formatStampDynamicDate(dynamicDatePreview);
  const scaleFactor = compact ? 0.8 : 1;
  const orgPx = Math.max(6, Math.round(organizationFontSize * scaleFactor));
  const namePx = Math.max(7, Math.round(nameFontSize * scaleFactor));
  const subPx = Math.max(6, Math.round(subtitleFontSize * scaleFactor));

  const dimensionClass =
    shape === 'circle'
      ? compact
        ? 'h-24 w-24 rounded-full'
        : 'h-36 w-36 rounded-full'
      : shape === 'oval'
        ? compact
          ? 'h-20 w-36 rounded-[999px]'
          : 'h-28 w-52 rounded-[999px]'
        : isFrameless
          ? compact
            ? 'min-h-16 w-40'
            : 'min-h-20 w-56'
          : compact
            ? 'h-20 w-36 rounded-sm'
            : 'h-24 w-52 rounded-sm';

  const innerRadius =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'oval'
        ? 'rounded-[999px]'
        : 'rounded-[2px]';

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-xl border border-border bg-canvas-desk',
        compact ? 'p-3' : 'p-6 min-h-[196px]',
      )}
    >
      <div className="rounded-lg bg-white px-5 py-4 shadow-xs border border-black/10 flex items-center justify-center">
        <div
          style={{
            borderColor: isFrameless ? 'transparent' : inkColor,
            color: inkColor,
          }}
          className={cn(
            'flex items-center justify-center text-center select-none',
            isFrameless ? 'p-1' : 'border-2 p-1.5',
            dimensionClass,
          )}
        >
          <div
            style={{ borderColor: isFrameless ? 'transparent' : inkColor }}
            className={cn(
              'h-full w-full px-2 flex flex-col items-center justify-center gap-0.5 overflow-hidden',
              !isFrameless && 'border',
              !isFrameless && innerRadius,
            )}
          >
            <span
              style={{
                fontFamily: formatFontFamilyCss(organizationFontFamily),
                fontSize: `${orgPx}px`,
              }}
              className="font-semibold uppercase leading-tight tracking-wide truncate max-w-full"
            >
              {organizationLine || 'NAMA ORGANISASI'}
            </span>
            <span
              style={{
                fontFamily: formatFontFamilyCss(nameFontFamily),
                fontSize: `${namePx}px`,
              }}
              className="font-bold uppercase leading-tight line-clamp-2 break-words max-w-full"
            >
              {name || 'NAMA CAP'}
            </span>
            {subtitleLine.trim().length > 0 && (
              <span
                style={{
                  fontFamily: formatFontFamilyCss(subtitleFontFamily),
                  fontSize: `${subPx}px`,
                }}
                className="uppercase leading-tight truncate max-w-full"
              >
                {subtitleLine.trim()}
              </span>
            )}
            {formattedDynamicDate.length > 0 &&
              formattedDynamicDate.toUpperCase() !== subtitleLine.trim().toUpperCase() && (
                <span
                  style={{
                    fontFamily: formatFontFamilyCss(subtitleFontFamily),
                    fontSize: `${Math.max(6, Math.round(subPx * 0.92))}px`,
                  }}
                  className="uppercase leading-tight tabular-nums truncate max-w-full"
                >
                  {formattedDynamicDate}
                </span>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
