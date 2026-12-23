import type { ReactNode } from 'react';
import { CheckCircle, Clock, XCircle } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import type { DocumentStatus } from '@/types/common.types';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  bordered?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-elevation-2 text-on-surface-variant',
  primary: 'bg-primary-container text-on-primary-container',
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container border border-danger',
  info: 'bg-info-container text-on-info-container',
};

export function Badge({ tone = 'neutral', bordered = false, icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        toneClasses[tone],
        bordered && tone !== 'danger' && 'border border-outline-variant',
        className,
      )}
    >
      {icon && (
        <span className="shrink-0 flex items-center" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}

export interface StatusBadgeProps {
  status: DocumentStatus;
  className?: string;
}

const statusConfig: Record<
  DocumentStatus,
  { label: string; tone: BadgeTone; icon: ReactNode }
> = {
  VALID: {
    label: 'VALID',
    tone: 'success',
    icon: <CheckCircle size={14} weight="fill" />,
  },
  PENDING: {
    label: 'PENDING',
    tone: 'warning',
    icon: <Clock size={14} weight="fill" />,
  },
  REVOKED: {
    label: 'DICABUT',
    tone: 'danger',
    icon: <XCircle size={14} weight="fill" />,
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <Badge tone={config.tone} icon={config.icon} className={className}>
      {config.label}
    </Badge>
  );
}
