import { CircleNotch } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface SpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const iconSize = {
  sm: 16,
  md: 24,
  lg: 32,
};

export function Spinner({ label = 'Memuat data...', size = 'md', className }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2.5 text-sm text-on-surface-variant', className)}
    >
      <CircleNotch
        size={iconSize[size]}
        weight="bold"
        className="animate-spin text-primary shrink-0"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export interface TableSkeletonProps {
  rows?: number;
  label?: string;
  embedded?: boolean;
}

export function TableSkeleton({
  rows = 4,
  label = 'Memuat daftar data...',
  embedded = false,
}: TableSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'p-5 space-y-3',
        !embedded && 'rounded-xl border border-border bg-surface',
      )}
    >
      <span className="sr-only">{label}</span>
      <div className="h-4 w-48 rounded skeleton-shimmer" />
      <div className="space-y-2.5 pt-1">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="grid grid-cols-4 gap-3">
            <div className="h-8 rounded-lg skeleton-shimmer col-span-2" />
            <div className="h-8 rounded-lg skeleton-shimmer" />
            <div className="h-8 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}
