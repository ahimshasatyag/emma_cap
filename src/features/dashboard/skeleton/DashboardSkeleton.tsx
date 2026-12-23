import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Memuat dashboard operasional...</span>

      {/* 4 Kartu Metrik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Card key={idx} padding="md" className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-40 max-w-full" />
            </div>
          </Card>
        ))}
      </div>

      {/* Grid Bawah: Aktivitas Terbaru (Kiri) + Kalender & Tata Kelola (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <Skeleton className="h-3.5 w-28" />
            </div>
            <div className="border-b border-border bg-elevation-1 px-4 py-3 grid grid-cols-12 gap-3">
              <Skeleton className="h-3.5 col-span-2" />
              <Skeleton className="h-3.5 col-span-5" />
              <Skeleton className="h-3.5 col-span-3" />
              <Skeleton className="h-3.5 col-span-2" />
            </div>
            <div className="divide-y divide-border/70">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="px-4 py-3.5 grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-6 sm:col-span-2">
                    <Skeleton className="h-7 w-24 rounded-xl" />
                  </div>
                  <div className="col-span-12 sm:col-span-5 space-y-1.5">
                    <Skeleton className="h-3.5 w-4/5" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <div className="col-span-6 sm:col-span-3 space-y-1.5">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <div className="col-span-6 sm:col-span-2 flex justify-end">
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {/* Skeleton Kalender */}
          <Card padding="md" className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
            <div className="grid grid-cols-7 gap-2 pt-1">
              {Array.from({ length: 35 }).map((_, idx) => (
                <div key={idx} className="flex justify-center">
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              ))}
            </div>
            <div className="border-t border-border pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          </Card>

          {/* Skeleton Peringatan Pencabutan */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-14 w-full rounded-xl" />
          </Card>

          {/* Skeleton Tindakan Tata Kelola */}
          <Card padding="md" className="space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </Card>
        </div>
      </div>
    </div>
  );
}
