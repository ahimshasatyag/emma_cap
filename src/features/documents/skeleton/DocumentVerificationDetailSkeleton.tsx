import { Skeleton } from '@/components/ui/Skeleton';

export function DocumentVerificationDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="divide-y divide-border">
      <span className="sr-only">Memuat detail verifikasi dokumen...</span>

      {/* Banner status */}
      <div className="px-6 py-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Skeleton className="h-6 w-6 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
        </div>
        <Skeleton className="h-6 w-20 rounded-full shrink-0" />
      </div>

      {/* Metadata + QR */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-44 max-w-full" />
            </div>
          ))}
          <div className="sm:col-span-2 pt-2 space-y-2">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-44 w-40 rounded-xl shrink-0" />
      </div>

      {/* Local Hash Checker */}
      <div className="p-6">
        <div className="rounded-xl border-2 border-dashed border-outline-variant/60 bg-elevation-1/50 p-6 flex flex-col items-center text-center space-y-3">
          <Skeleton className="h-11 w-11 rounded-xl" />
          <div className="space-y-2 flex flex-col items-center w-full">
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-3.5 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-44 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
