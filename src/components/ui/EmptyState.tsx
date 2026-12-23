import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  embedded?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  embedded = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-12 text-center',
        !embedded && 'rounded-xl border border-dashed border-outline-variant bg-surface',
        className,
      )}
    >
      <div
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-elevation-2 text-on-surface-variant"
        aria-hidden="true"
      >
        {icon}
      </div>
      <h3 className="text-base font-semibold text-on-surface">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-on-surface-variant leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
