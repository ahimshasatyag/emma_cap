import { Skeleton } from '@/components/ui/Skeleton';

export interface DocumentTemplatesSkeletonProps {
  cards?: number;
}

export function DocumentTemplatesSkeleton({ cards = 3 }: DocumentTemplatesSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      <span className="sr-only">Memuat daftar template dokumen...</span>

      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-border/80 bg-elevation-1/55 p-4 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-44 max-w-full" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full shrink-0" />
            </div>

            <div className="flex items-center justify-center rounded-xl border border-border/70 bg-canvas-desk/70 p-4">
              <Skeleton className="w-36 aspect-[595/842] rounded-[4px]" />
            </div>

            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>

            <div className="space-y-1.5">
              <Skeleton className="h-7 w-full rounded-lg" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Skeleton className="h-9 flex-1 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
