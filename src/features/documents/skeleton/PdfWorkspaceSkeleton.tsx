import { Skeleton } from '@/components/ui/Skeleton';

export interface PdfWorkspaceSkeletonProps {
  /** 'dropzone' untuk tampilan awal unggah PDF; 'workspace' untuk kanvas PDF 3-panel */
  variant?: 'dropzone' | 'workspace';
}

export function PdfWorkspaceSkeleton({ variant = 'workspace' }: PdfWorkspaceSkeletonProps) {
  if (variant === 'dropzone') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border-2 border-dashed border-outline-variant/60 bg-elevation-1/50 p-8 sm:p-10 flex flex-col items-center text-center"
      >
        <span className="sr-only">Memuat workspace pembubuhan cap...</span>

        <Skeleton className="mb-4 h-14 w-14 rounded-xl" />
        <Skeleton className="h-5 w-72 max-w-full" />
        <div className="mt-2 space-y-1.5 flex flex-col items-center w-full max-w-md">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Skeleton className="h-10 w-40 rounded-lg" />
          <Skeleton className="h-10 w-52 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 flex flex-col lg:flex-row min-h-[540px]"
    >
      <span className="sr-only">Merender halaman PDF menggunakan worker lokal...</span>

      {/* Panel thumbnail kiri */}
      <div className="w-full lg:w-44 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-surface p-3 space-y-3">
        <Skeleton className="h-3.5 w-24" />
        <div className="flex lg:flex-col gap-2.5">
          <Skeleton className="h-32 w-28 lg:w-full rounded-xl shrink-0" />
          <Skeleton className="h-32 w-28 lg:w-full rounded-xl shrink-0" />
        </div>
      </div>

      {/* Kanvas PDF tengah */}
      <div className="flex-1 bg-canvas-desk p-6 sm:p-8 flex items-start justify-center">
        <Skeleton className="w-full max-w-[560px] h-[640px] rounded-md" />
      </div>

      {/* Toolbox cap kanan */}
      <div className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-surface p-4 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-56" />
        </div>
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
    </div>
  );
}
