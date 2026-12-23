import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

export interface VerifySkeletonProps {
  /** 'page' merender seluruh struktur VerifyPage; 'result' hanya bagian hasil token */
  variant?: 'page' | 'result';
  /** Tampilkan juga blok skeleton hasil verifikasi saat rute membawa token */
  hasToken?: boolean;
}

function ResultBlockSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Memeriksa status dokumen pada registri...</span>

      <div className="px-6 py-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Skeleton className="h-6 w-6 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
        </div>
        <Skeleton className="h-6 w-20 rounded-full shrink-0" />
      </div>

      <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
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
    </div>
  );
}

export function VerifySkeleton({ variant = 'page', hasToken = false }: VerifySkeletonProps) {
  if (variant === 'result') {
    return <ResultBlockSkeleton />;
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div role="status" aria-live="polite">
        <span className="sr-only">Memuat halaman verifikasi dokumen...</span>

        {/* Header VerifyPage */}
        <div className="px-5 pt-5 pb-2 sm:px-6 space-y-2">
          <Skeleton className="h-7 w-72 max-w-full" />
          <Skeleton className="h-4 w-[520px] max-w-full" />
        </div>

        {/* Form Token Verifikasi atau Nomor Dokumen */}
        <div className="px-5 py-3 sm:px-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="h-10 sm:w-[148px] rounded-lg shrink-0" />
        </div>

        {/* Opsional: blok hasil verifikasi saat rute menyertakan token */}
        {hasToken && <ResultBlockSkeleton />}

        {/* Dropzone Uji Kecocokan Hash SHA-256 Lokal (LocalHashChecker) */}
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
    </Card>
  );
}
