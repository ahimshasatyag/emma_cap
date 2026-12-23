import { Skeleton } from '@/components/ui/Skeleton';

export interface StampsSkeletonProps {
  cards?: number;
}

export function StampsSkeleton({ cards = 6 }: StampsSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      <span className="sr-only">Memuat daftar master cap...</span>

      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-border/80 bg-elevation-1/55 p-4 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-40 max-w-full" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full shrink-0" />
            </div>

            <Skeleton className="h-32 w-full rounded-xl" />

            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              {Array.from({ length: 4 }).map((__, metaIdx) => (
                <div key={metaIdx} className="space-y-1">
                  <Skeleton className="h-2.5 w-14" />
                  <Skeleton className="h-3.5 w-24" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
