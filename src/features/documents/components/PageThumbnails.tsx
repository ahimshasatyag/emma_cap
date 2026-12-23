import { useEffect, useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { cn } from '@/lib/cn';

interface ThumbnailItemProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  stampCount: number;
  onSelect: () => void;
}

function ThumbnailItem({
  pdfDoc,
  pageNumber,
  active,
  stampCount,
  onSelect,
}: ThumbnailItemProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = 112 / baseViewport.width;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        });
        return renderTask.promise;
      })
      .catch(() => {
        // Abaikan pembatalan render thumbnail
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'w-full rounded-xl border p-2 text-left transition-colors duration-150 flex flex-col items-center gap-2',
        active
          ? 'border-primary bg-primary-container/35 ring-1 ring-primary'
          : 'border-border bg-surface hover:bg-elevation-2',
      )}
    >
      <div className="w-full overflow-hidden rounded-md border border-border/70 bg-white flex justify-center">
        <canvas ref={canvasRef} className="block max-w-full h-auto" />
      </div>
      <div className="w-full flex items-center justify-between text-xs px-0.5">
        <span className="font-mono font-medium text-on-surface tabular-nums">
          Hal. {pageNumber}
        </span>
        {stampCount > 0 && (
          <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container tabular-nums">
            {stampCount} cap
          </span>
        )}
      </div>
    </button>
  );
}

export interface PageThumbnailsProps {
  pdfDoc: PDFDocumentProxy;
  pageCount: number;
  currentPage: number;
  stampCountsByPage: Record<number, number>;
  onSelectPage: (page: number) => void;
}

export function PageThumbnails({
  pdfDoc,
  pageCount,
  currentPage,
  stampCountsByPage,
  onSelectPage,
}: PageThumbnailsProps) {
  return (
    <aside
      aria-label="Navigasi halaman PDF"
      className="w-full lg:w-44 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-surface p-3 overflow-x-auto lg:overflow-y-auto"
    >
      <p className="mb-2.5 text-xs font-semibold text-on-surface-variant">
        Halaman ({pageCount})
      </p>
      <div className="flex lg:flex-col gap-2.5">
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((pageNum) => (
          <div key={pageNum} className="w-28 lg:w-full shrink-0">
            <ThumbnailItem
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              active={currentPage === pageNum}
              stampCount={stampCountsByPage[pageNum] ?? 0}
              onSelect={() => onSelectPage(pageNum)}
            />
          </div>
        ))}
      </div>
    </aside>
  );
}
