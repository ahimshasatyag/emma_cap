import { Skeleton } from '@/components/ui/Skeleton';

export interface DocumentsListSkeletonProps {
  rows?: number;
}

export function DocumentsListSkeleton({ rows = 5 }: DocumentsListSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">Memuat riwayat dokumen bercap...</span>

      <div className="border-b border-border bg-elevation-1 px-4 py-3 grid grid-cols-12 gap-4">
        <Skeleton className="h-3.5 col-span-3" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-3" />
      </div>

      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-4 py-3.5 grid grid-cols-12 gap-4 items-center">
            {/* Dokumen */}
            <div className="col-span-12 sm:col-span-3 space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-36 max-w-full" />
            </div>

            {/* Status */}
            <div className="col-span-6 sm:col-span-2">
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>

            {/* Hash SHA-256 */}
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-28 max-w-full" />
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>

            {/* Penerbit & Waktu */}
            <div className="col-span-6 sm:col-span-2 space-y-1.5">
              <Skeleton className="h-3.5 w-28 max-w-full" />
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>

            {/* Tindakan: Unduh, Verifikasi, Cabut */}
            <div className="col-span-6 sm:col-span-3 flex flex-wrap justify-end gap-1.5">
              <Skeleton className="h-9 w-20 rounded-lg" />
              <Skeleton className="h-9 w-24 rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
