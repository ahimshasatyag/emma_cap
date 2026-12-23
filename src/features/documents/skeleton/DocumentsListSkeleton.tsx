import { Skeleton } from '@/components/ui/Skeleton';

export interface DocumentsListSkeletonProps {
  rows?: number;
}

export function DocumentsListSkeleton({ rows = 5 }: DocumentsListSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">Memuat riwayat dokumen bercap...</span>

      <div className="border-b border-border bg-elevation-1 px-4 py-3 grid grid-cols-12 gap-4">
        <Skeleton className="h-3.5 col-span-4" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
      </div>

      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-4 py-4 grid grid-cols-12 gap-4 items-center">
            <div className="col-span-12 sm:col-span-4 space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-36" />
            </div>
            <div className="col-span-6 sm:col-span-2">
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="col-span-6 sm:col-span-2 flex justify-end gap-1.5">
              <Skeleton className="h-9 w-16 rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
