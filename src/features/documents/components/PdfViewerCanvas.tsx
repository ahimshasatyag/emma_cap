import { useEffect, useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PageDimensions, RectBox } from '@/lib/coords';
import type { StampPlacementItem } from '../types/document.types';
import { StampOverlay } from './StampOverlay';

export interface PdfViewerCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  canvasSize: PageDimensions;
  onCanvasSizeChange: (size: PageDimensions) => void;
  placements: StampPlacementItem[];
  selectedId: string | null;
  getScreenRect: (item: StampPlacementItem) => RectBox;
  onSelectPlacement: (id: string | null) => void;
  onUpdateScreenRect: (id: string, nextRect: RectBox) => void;
  onRemovePlacement: (id: string) => void;
}

export function PdfViewerCanvas({
  pdfDoc,
  pageNumber,
  zoom,
  canvasSize,
  onCanvasSizeChange,
  placements,
  selectedId,
  getScreenRect,
  onSelectPlacement,
  onUpdateScreenRect,
  onRemovePlacement,
}: PdfViewerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const viewport = page.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssWidth = Math.round(viewport.width);
        const cssHeight = Math.round(viewport.height);

        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        onCanvasSizeChange({ width: cssWidth, height: cssHeight });

        const scaledViewport = page.getViewport({ scale: zoom * dpr });
        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport: scaledViewport,
        });

        return renderTask.promise;
      })
      .catch(() => {
        // Abaikan pembatalan render saat ganti halaman/zoom cepat
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, zoom, onCanvasSizeChange]);

  return (
    <div className="flex-1 overflow-auto bg-canvas-desk p-4 sm:p-8 flex items-start justify-center min-h-[540px]">
      <div
        className="relative bg-white shadow-md border border-black/10 shrink-0"
        style={{
          width: canvasSize.width > 0 ? `${canvasSize.width}px` : undefined,
          height: canvasSize.height > 0 ? `${canvasSize.height}px` : undefined,
        }}
      >
        <canvas ref={canvasRef} className="block" />
        <StampOverlay
          items={placements}
          selectedId={selectedId}
          canvasSize={canvasSize}
          getScreenRect={getScreenRect}
          onSelect={onSelectPlacement}
          onUpdateScreenRect={onUpdateScreenRect}
          onRemove={onRemovePlacement}
        />
      </div>
    </div>
  );
}
