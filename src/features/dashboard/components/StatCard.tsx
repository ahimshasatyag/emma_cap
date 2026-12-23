import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface StatCardProps {
  label: string;
  value: number | string;
  helperText: string;
  icon: ReactNode;
  tone?: 'default' | 'success' | 'danger' | 'primary';
  prominent?: boolean;
}

const iconToneStyles = {
  default: 'bg-elevation-2 text-on-surface-variant',
  success: 'bg-success-container text-on-success-container',
  danger: 'bg-danger-container text-on-danger-container',
  primary: 'bg-primary-container text-on-primary-container',
};

export function StatCard({
  label,
  value,
  helperText,
  icon,
  tone = 'default',
  prominent = false,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface p-5 flex flex-col justify-between gap-3',
        prominent && 'border-outline/50 bg-elevation-1',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-on-surface-variant">{label}</p>
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            iconToneStyles[tone],
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight text-on-surface tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-on-surface-variant">{helperText}</p>
      </div>
    </div>
  );
}
