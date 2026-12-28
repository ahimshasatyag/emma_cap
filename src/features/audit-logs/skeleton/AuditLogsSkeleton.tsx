import { Skeleton } from '@/components/ui/Skeleton';

export interface AuditLogsSkeletonProps {
  rows?: number;
}

export function AuditLogsSkeleton({ rows = 6 }: AuditLogsSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">Memuat catatan audit log...</span>

      <div className="border-b border-border bg-elevation-1 px-4 py-3 grid grid-cols-12 gap-4">
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-4" />
      </div>

      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-4 py-3.5 grid grid-cols-12 gap-4 items-center">
            {/* Waktu */}
            <div className="col-span-6 sm:col-span-2">
              <Skeleton className="h-3.5 w-28 max-w-full" />
            </div>

            {/* ActionBadge compact (rounded-xl) */}
            <div className="col-span-6 sm:col-span-2">
              <Skeleton className="h-7 w-28 rounded-xl" />
            </div>

            {/* Akun */}
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-28 max-w-full" />
              <Skeleton className="h-3 w-16" />
            </div>

            {/* Target */}
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-24 max-w-full" />
              <Skeleton className="h-3 w-16" />
            </div>

            {/* Rincian Aktivitas */}
            <div className="col-span-12 sm:col-span-4 space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border/70 px-5 py-3 flex items-center justify-between gap-3">
        <Skeleton className="h-3.5 w-52 max-w-full" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
