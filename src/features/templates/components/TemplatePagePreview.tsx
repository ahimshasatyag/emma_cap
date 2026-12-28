import { cn } from '@/lib/cn';
import type { StampTemplate } from '@/features/stamps/types/stamp.types';
import type { DocumentTemplateSlot } from '../types/template.types';

export interface TemplatePagePreviewProps {
  pageWidth: number;
  pageHeight: number;
  slots: DocumentTemplateSlot[];
  stampsById: Map<string, StampTemplate>;
  previewPage?: number;
}

export function TemplatePagePreview({
  pageWidth,
  pageHeight,
  slots,
  stampsById,
  previewPage = 1,
}: TemplatePagePreviewProps) {
  const safeW = pageWidth > 0 ? pageWidth : 595.28;
  const safeH = pageHeight > 0 ? pageHeight : 841.89;
  const visibleSlots = slots.filter((slot) => slot.pageNumber === previewPage);
  const otherPageCount = slots.filter((slot) => slot.pageNumber !== previewPage).length;

  return (
    <div className="relative flex items-center justify-center rounded-xl border border-border/80 bg-canvas-desk p-4">
      <div
        className="relative w-36 aspect-[595/842] rounded-[4px] border border-black/15 bg-white shadow-sm overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Sketsa garis kop dan isi dokumen A4 agar posisi cap langsung terbaca secara spasial */}
        <div className="absolute inset-x-3 top-3 space-y-1.5 opacity-35">
          <div className="h-1.5 w-16 rounded-full bg-zinc-400" />
          <div className="h-[1.5px] w-full bg-zinc-300" />
          <div className="pt-1.5 space-y-1">
            <div className="h-1 w-full rounded-full bg-zinc-300" />
            <div className="h-1 w-11/12 rounded-full bg-zinc-300" />
            <div className="h-1 w-4/5 rounded-full bg-zinc-300" />
            <div className="h-1 w-9/12 rounded-full bg-zinc-200" />
          </div>
          <div className="pt-2 space-y-1">
            <div className="h-1 w-full rounded-full bg-zinc-200" />
            <div className="h-1 w-5/6 rounded-full bg-zinc-200" />
            <div className="h-1 w-2/3 rounded-full bg-zinc-200" />
          </div>
        </div>

        {/* Overlay posisi cap sesuai proporsi koordinat PDF asli */}
        {visibleSlots.map((slot) => {
          const stamp = stampsById.get(slot.stampId);
          const inkColor = stamp?.inkColor ?? '#9E0B0F';
          const shape = stamp?.shape ?? 'rectangle';
          const leftPct = (slot.pdfRect.x / safeW) * 100;
          const bottomPct = (slot.pdfRect.y / safeH) * 100;
          const widthPct = (slot.pdfRect.width / safeW) * 100;
          const heightPct = (slot.pdfRect.height / safeH) * 100;

          return (
            <div
              key={slot.id}
              style={{
                left: `${leftPct}%`,
                bottom: `${bottomPct}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
                transform: `rotate(${slot.rotation}deg)`,
                opacity: slot.opacity,
                borderColor: shape === 'none' ? 'transparent' : inkColor,
                color: inkColor,
                backgroundColor: shape === 'none' ? `${inkColor}14` : `${inkColor}10`,
              }}
              className={cn(
                'absolute flex items-center justify-center px-0.5 text-center',
                shape !== 'none' && 'border-[1.5px]',
                shape === 'circle' && 'rounded-full',
                shape === 'oval' && 'rounded-[999px]',
                shape === 'rectangle' && 'rounded-[2px]',
                shape === 'none' && 'rounded-[2px]',
              )}
            >
              <span className="truncate text-[5px] font-bold uppercase leading-none tracking-tight">
                {stamp?.code?.replace(/^CAP-/, '') ?? 'CAP'}
              </span>
            </div>
          );
        })}
      </div>

      {otherPageCount > 0 && (
        <span className="absolute right-2.5 bottom-2.5 rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-on-surface-variant shadow-xs tabular-nums">
          +{otherPageCount} di hal. lain
        </span>
      )}
    </div>
  );
}
