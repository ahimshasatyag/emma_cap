import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowsOutSimple, QrCode, Trash } from '@phosphor-icons/react';
import type { PageDimensions, RectBox } from '@/lib/coords';
import { formatFontFamilyCss, loadGoogleFontStylesheet } from '@/lib/googleFonts';
import { formatStampDynamicDate } from '@/features/stamps/types/stamp.types';
import { cn } from '@/lib/cn';
import type { StampPlacementItem } from '../types/document.types';

export interface StampOverlayProps {
  items: StampPlacementItem[];
  selectedId: string | null;
  canvasSize: PageDimensions;
  getScreenRect: (item: StampPlacementItem) => RectBox;
  onSelect: (id: string | null) => void;
  onUpdateScreenRect: (id: string, nextRect: RectBox) => void;
  onRemove: (id: string) => void;
}

export function StampOverlay({
  items,
  selectedId,
  canvasSize,
  getScreenRect,
  onSelect,
  onUpdateScreenRect,
  onRemove,
}: StampOverlayProps) {
  const dragStateRef = useRef<{
    mode: 'move' | 'resize';
    id: string;
    startX: number;
    startY: number;
    startRect: RectBox;
  } | null>(null);

  useEffect(() => {
    items.forEach((item) => {
      if (item.nameFontFamily) loadGoogleFontStylesheet(item.nameFontFamily);
      if (item.organizationFontFamily) loadGoogleFontStylesheet(item.organizationFontFamily);
      if (item.subtitleFontFamily) loadGoogleFontStylesheet(item.subtitleFontFamily);
    });
  }, [items]);

  const beginPointerAction = (
    event: PointerEvent<HTMLElement>,
    mode: 'move' | 'resize',
    item: StampPlacementItem,
  ) => {
    event.stopPropagation();
    onSelect(item.id);
    const rect = getScreenRect(item);
    dragStateRef.current = {
      mode,
      id: item.id,
      startX: event.clientX,
      startY: event.clientY,
      startRect: rect,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const state = dragStateRef.current;
    if (!state) return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (state.mode === 'move') {
      onUpdateScreenRect(state.id, {
        ...state.startRect,
        x: state.startRect.x + dx,
        y: state.startRect.y + dy,
      });
    } else {
      onUpdateScreenRect(state.id, {
        ...state.startRect,
        width: Math.max(48, state.startRect.width + dx),
        height: Math.max(48, state.startRect.height + dy),
      });
    }
  };

  const handlePointerEnd = () => {
    dragStateRef.current = null;
  };

  const handleKeyNudge = (event: KeyboardEvent<HTMLDivElement>, item: StampPlacementItem) => {
    const step = event.shiftKey ? 12 : 4;
    const rect = getScreenRect(item);

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onUpdateScreenRect(item.id, { ...rect, x: rect.x - step });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onUpdateScreenRect(item.id, { ...rect, x: rect.x + step });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      onUpdateScreenRect(item.id, { ...rect, y: rect.y - step });
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      onUpdateScreenRect(item.id, { ...rect, y: rect.y + step });
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onRemove(item.id);
    }
  };

  if (canvasSize.width <= 0 || canvasSize.height <= 0) return null;

  return (
    <div
      className="absolute inset-0 select-none"
      onPointerDown={() => onSelect(null)}
    >
      {items.map((item) => {
        const rect = getScreenRect(item);
        const isSelected = item.id === selectedId;

        return (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            aria-label={`${item.label}. Gunakan tombol panah untuk menggeser posisi, Shift+Panah untuk langkah cepat, atau Delete untuk menghapus.`}
            aria-pressed={isSelected}
            onPointerDown={(event) => beginPointerAction(event, 'move', item)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={(event) => handleKeyNudge(event, item)}
            style={{
              left: `${rect.x}px`,
              top: `${rect.y}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
              transform: `rotate(${item.rotation}deg)`,
              opacity: item.opacity,
            }}
            className={cn(
              'absolute touch-none flex items-center justify-center cursor-move transition-shadow',
              /* Sesuai PRD Bagian 4: border-2 border-dashed border-outline bg-transparent */
              isSelected
                ? 'border-2 border-dashed border-outline bg-transparent z-20'
                : 'border border-dashed border-transparent hover:border-outline-variant z-10',
            )}
          >
            {item.kind === 'qr' ? (
              <div className="h-full w-full rounded bg-white/95 border border-[#3d1c20] p-1.5 flex flex-col items-center justify-between text-[#3d1c20] pointer-events-none">
                <QrCode size={Math.max(24, Math.min(rect.width, rect.height) - 28)} weight="regular" />
                <span className="text-[9px] font-mono font-semibold tracking-tight truncate max-w-full">
                  QR VERIFIKASI
                </span>
              </div>
            ) : (
              (() => {
                const baseWidth = item.shape === 'circle' ? 124 : 158;
                const boxScale = Math.max(0.65, Math.min(2.2, rect.width / baseWidth));
                const orgFontPx = Math.max(6, (item.organizationFontSize ?? 9) * boxScale);
                const titleFontPx = Math.max(8, (item.nameFontSize ?? 12) * boxScale);
                const subFontPx = Math.max(6, (item.subtitleFontSize ?? 9) * boxScale);
                const formattedDynamicDate = formatStampDynamicDate(item.dynamicText);

                return (
                  <div
                    style={{
                      borderColor: item.shape === 'none' ? 'transparent' : item.inkColor,
                      color: item.inkColor,
                    }}
                    className={cn(
                      'h-full w-full flex flex-col items-center justify-center text-center pointer-events-none',
                      item.shape === 'none' ? 'p-1' : 'border-2 p-1.5',
                      item.shape === 'circle' && 'rounded-full',
                      item.shape === 'oval' && 'rounded-[999px]',
                      item.shape === 'rectangle' && 'rounded-sm',
                    )}
                  >
                    <div
                      style={{ borderColor: item.shape === 'none' ? 'transparent' : item.inkColor }}
                      className={cn(
                        'h-full w-full flex flex-col items-center justify-center gap-0.5 px-2 overflow-hidden',
                        item.shape !== 'none' && 'border',
                        item.shape === 'circle' && 'rounded-full',
                        item.shape === 'oval' && 'rounded-[999px]',
                        item.shape === 'rectangle' && 'rounded-[2px]',
                      )}
                    >
                      {item.organizationLine && (
                        <span
                          style={{
                            fontFamily: formatFontFamilyCss(item.organizationFontFamily),
                            fontSize: `${orgFontPx}px`,
                          }}
                          className="font-semibold leading-tight uppercase truncate max-w-full"
                        >
                          {item.organizationLine}
                        </span>
                      )}
                      <span
                        style={{
                          fontFamily: formatFontFamilyCss(item.nameFontFamily),
                          fontSize: `${titleFontPx}px`,
                        }}
                        className="font-bold leading-tight uppercase line-clamp-2 break-words max-w-full"
                      >
                        {item.label}
                      </span>
                      {item.subtitleLine?.trim() && (
                        <span
                          style={{
                            fontFamily: formatFontFamilyCss(item.subtitleFontFamily),
                            fontSize: `${subFontPx}px`,
                          }}
                          className="font-semibold leading-tight uppercase truncate max-w-full"
                        >
                          {item.subtitleLine.trim()}
                        </span>
                      )}
                      {formattedDynamicDate &&
                        formattedDynamicDate.toUpperCase() !==
                          (item.subtitleLine ?? '').trim().toUpperCase() && (
                          <span
                            style={{
                              fontFamily: formatFontFamilyCss(item.subtitleFontFamily),
                              fontSize: `${Math.max(6, subFontPx * 0.92)}px`,
                            }}
                            className="font-semibold leading-tight uppercase tabular-nums truncate max-w-full"
                          >
                            {formattedDynamicDate}
                          </span>
                        )}
                    </div>
                  </div>
                );
              })()
            )}

            {isSelected && (
              <>
                <button
                  type="button"
                  aria-label={`Hapus ${item.label}`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemove(item.id);
                  }}
                  className="absolute -top-3.5 -right-3.5 flex h-7 w-7 items-center justify-center rounded-full border border-danger bg-danger-container text-on-danger-container shadow-sm hover:bg-danger hover:text-on-danger"
                >
                  <Trash size={13} weight="bold" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  aria-label={`Ubah ukuran ${item.label}`}
                  onPointerDown={(event) => beginPointerAction(event, 'resize', item)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  className="absolute -bottom-3 -right-3 flex h-7 w-7 items-center justify-center rounded-full border border-outline bg-surface text-on-surface shadow-sm cursor-nwse-resize"
                >
                  <ArrowsOutSimple size={13} weight="bold" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
