import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ShieldCheck,
  WarningOctagon,
} from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import type { StampedDocumentRecord } from '@/features/documents/types/document.types';

export interface RevokedAlertsCardProps {
  alerts: StampedDocumentRecord[];
  totalRevokedCount: number;
}

export function RevokedAlertsCard({
  alerts,
  totalRevokedCount,
}: RevokedAlertsCardProps) {
  const hasAlerts = alerts.length > 0;

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          {hasAlerts ? (
            <WarningOctagon
              size={18}
              weight="fill"
              className="shrink-0 text-danger"
              aria-hidden="true"
            />
          ) : (
            <ShieldCheck
              size={18}
              weight="fill"
              className="shrink-0 text-success"
              aria-hidden="true"
            />
          )}
          <h2 className="text-sm font-semibold text-on-surface truncate">
            Peringatan Pencabutan
          </h2>
        </div>

        <span
          className={
            hasAlerts
              ? 'shrink-0 rounded-full bg-danger-container px-2 py-0.5 text-[11px] font-semibold tabular-nums text-on-danger-container'
              : 'shrink-0 rounded-full bg-success-container px-2 py-0.5 text-[11px] font-semibold text-on-success-container'
          }
        >
          {hasAlerts ? `${totalRevokedCount} dicabut` : 'Aman'}
        </span>
      </div>

      <div className="px-4 pb-4">
        {!hasAlerts ? (
          <p className="rounded-xl border border-dashed border-border bg-elevation-1/50 px-3 py-2.5 text-xs text-on-surface-variant">
            Belum ada dokumen yang dicabut.
          </p>
        ) : (
          <div className="space-y-2">
            <ul className="space-y-2">
              {alerts.map((doc) => (
                <li key={doc.id}>
                  <Link
                    to={`/documents/verify/${doc.verifyToken}`}
                    className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-elevation-1/60 px-3 py-2 transition-colors hover:border-danger/45 hover:bg-elevation-2/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium text-on-surface group-hover:text-primary transition-colors">
                        {doc.title}
                      </p>
                      <p className="truncate text-xs text-on-surface-variant">
                        <span className="font-mono font-semibold text-danger">
                          {doc.documentNumber}
                        </span>
                        {doc.revokeReason && <span> · {doc.revokeReason}</span>}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={15}
                      weight="bold"
                      className="shrink-0 text-on-surface-variant transition-colors group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            {totalRevokedCount > alerts.length && (
              <Link
                to="/documents"
                className="inline-flex min-h-8 items-center gap-1 pt-0.5 text-xs font-medium text-primary hover:text-secondary transition-colors"
              >
                <span>Lihat semua ({totalRevokedCount})</span>
                <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
