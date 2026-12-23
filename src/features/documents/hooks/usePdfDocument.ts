import { useEffect, useState } from 'react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import type { PageDimensions } from '@/lib/coords';

GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export interface UsePdfDocumentResult {
  pdfDoc: PDFDocumentProxy | null;
  pageCount: number;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageDimensions: PageDimensions;
  isLoading: boolean;
  error: string | null;
}

interface LoadedPdfState {
  source: Uint8Array;
  doc: PDFDocumentProxy | null;
  pageCount: number;
  error: string | null;
}

const DEFAULT_PAGE_DIMENSIONS: PageDimensions = {
  width: 595.28,
  height: 841.89,
};

export function usePdfDocument(pdfBytes: Uint8Array | null): UsePdfDocumentResult {
  const [loaded, setLoaded] = useState<LoadedPdfState | null>(null);
  const [pageSelection, setPageSelection] = useState<{
    source: Uint8Array | null;
    page: number;
  }>({ source: null, page: 1 });
  const [pageDimensions, setPageDimensions] = useState<PageDimensions>(DEFAULT_PAGE_DIMENSIONS);

  useEffect(() => {
    if (!pdfBytes) return;

    let cancelled = false;
    const loadingTask = getDocument({ data: pdfBytes.slice() });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setLoaded({
          source: pdfBytes,
          doc,
          pageCount: doc.numPages,
          error: null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLoaded({
          source: pdfBytes,
          doc: null,
          pageCount: 0,
          error: 'Gagal merender berkas PDF. Pastikan berkas tidak terenkripsi atau rusak.',
        });
      });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
    };
  }, [pdfBytes]);

  const activeLoaded = pdfBytes && loaded?.source === pdfBytes ? loaded : null;
  const pdfDoc = activeLoaded?.doc ?? null;
  const pageCount = activeLoaded?.pageCount ?? 0;
  const error = activeLoaded?.error ?? null;
  const isLoading = Boolean(pdfBytes) && activeLoaded === null;
  const currentPage =
    pdfBytes && pageSelection.source === pdfBytes
      ? Math.max(1, Math.min(pageSelection.page, Math.max(1, pageCount)))
      : 1;

  const setCurrentPage = (page: number) => {
    setPageSelection({ source: pdfBytes, page });
  };

  useEffect(() => {
    if (!pdfDoc || currentPage < 1 || currentPage > pdfDoc.numPages) return;
    let cancelled = false;

    pdfDoc
      .getPage(currentPage)
      .then((page) => {
        if (cancelled) return;
        const viewport = page.getViewport({ scale: 1 });
        setPageDimensions({
          width: viewport.width,
          height: viewport.height,
        });
      })
      .catch(() => {
        // Pertahankan dimensi terakhir jika pembacaan halaman gagal
      });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, currentPage]);

  return {
    pdfDoc,
    pageCount,
    currentPage,
    setCurrentPage,
    pageDimensions,
    isLoading,
    error,
  };
}
