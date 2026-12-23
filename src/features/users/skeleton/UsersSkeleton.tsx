import { Skeleton } from '@/components/ui/Skeleton';

export interface UsersSkeletonProps {
  mode?: 'accounts' | 'permissions';
  rows?: number;
}

export function UsersSkeleton({ mode = 'accounts', rows = 5 }: UsersSkeletonProps) {
  if (mode === 'permissions') {
    return (
      <div role="status" aria-live="polite" className="px-5 pt-2 pb-6 sm:px-6">
        <span className="sr-only">Memuat pengaturan izin cap staf...</span>

        <div className="grid grid-cols-1 lg:grid-cols-[288px_1fr] gap-5 items-start">
          {/* Panel kiri daftar staf */}
          <div className="space-y-2.5">
            <Skeleton className="h-3.5 w-32" />
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border/80 bg-elevation-1/50 p-3 flex items-center gap-3"
                >
                  <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-44 max-w-full" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Panel kanan daftar switch cap */}
          <div className="rounded-xl border border-border/80 bg-elevation-1/40 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 w-32 rounded-lg" />
                <Skeleton className="h-9 w-24 rounded-lg" />
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-2.5">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 w-64 rounded-xl" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border/80 bg-surface p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-6 w-11 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">Memuat daftar akun staf...</span>

      <div className="border-b border-border bg-elevation-1 px-4 py-3 grid grid-cols-12 gap-4">
        <Skeleton className="h-3.5 col-span-4" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
        <Skeleton className="h-3.5 col-span-2" />
      </div>

      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-4 py-3.5 grid grid-cols-12 gap-4 items-center">
            <div className="col-span-12 sm:col-span-4 flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-48 max-w-full" />
              </div>
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
            <div className="col-span-12 sm:col-span-2 flex justify-end">
              <Skeleton className="h-9 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border/70 px-5 py-3 flex items-center justify-between gap-3">
        <Skeleton className="h-3.5 w-52" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
