import { cn } from '@/lib/cn';
import { AUDIT_ACTION_META } from '../types/auditActionMeta';
import type { AuditAction } from '../types/audit.types';

export interface ActionBadgeProps {
  action: AuditAction;
  compact?: boolean;
  className?: string;
}

export function ActionBadge({ action, compact = false, className }: ActionBadgeProps) {
  const meta = AUDIT_ACTION_META[action];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-1 text-xs font-medium text-on-surface shadow-2xs whitespace-nowrap',
        className,
      )}
    >
      <span className={cn('shrink-0 flex items-center', meta.iconClassName)} aria-hidden="true">
        {meta.icon}
      </span>
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
