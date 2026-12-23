import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClockCounterClockwise, DownloadSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { exportAuditLogsToCsv, fetchAuditLogs } from '../api/auditApi';
import { AuditFilterBar } from '../components/AuditFilterBar';
import { AuditTable } from '../components/AuditTable';
import { AuditLogsSkeleton } from '../skeleton/AuditLogsSkeleton';
import type { AuditFilterParams } from '../types/audit.types';

const DEFAULT_FILTERS: AuditFilterParams = {
  search: '',
  action: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export function AuditLogsPage() {
  const { notify } = useToast();
  const [filters, setFilters] = useState<AuditFilterParams>(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 200);

  const { data: logs = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: fetchAuditLogs,
  });

  const filteredLogs = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filters.action !== 'ALL' && entry.action !== filters.action) return false;

      const entryDate = entry.timestamp.slice(0, 10);
      if (filters.dateFrom && entryDate < filters.dateFrom) return false;
      if (filters.dateTo && entryDate > filters.dateTo) return false;

      if (!query) return true;
      return (
        entry.actorName.toLowerCase().includes(query) ||
        entry.targetId.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        (entry.metadata?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [logs, debouncedSearch, filters.action, filters.dateFrom, filters.dateTo]);

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;
    exportAuditLogsToCsv(filteredLogs);
    notify({
      tone: 'success',
      title: `${filteredLogs.length} baris audit log diekspor ke CSV`,
    });
  };

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
            Audit Log Aktivitas
          </h1>
          <p className="text-sm text-on-surface-variant">
            Catatan jejak operasional bersifat append-only (tidak dapat diubah atau dihapus).
          </p>
        </div>

        <Button
          variant="primary"
          disabled={filteredLogs.length === 0}
          onClick={handleExportCsv}
          leftIcon={<DownloadSimple size={18} weight="bold" />}
          className="shrink-0"
        >
          Ekspor CSV ({filteredLogs.length})
        </Button>
      </div>

      <div className="px-5 py-3 sm:px-6">
        <AuditFilterBar
          embedded
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />
      </div>

      {isLoading ? (
        <AuditLogsSkeleton rows={6} />
      ) : isError ? (
        <div className="p-6 space-y-3">
          <p className="text-sm text-danger">Gagal mengambil data audit log.</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            Muat Ulang
          </Button>
        </div>
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          embedded
          icon={<ClockCounterClockwise size={24} weight="regular" />}
          title={
            logs.length === 0
              ? 'Belum ada catatan pada audit log'
              : 'Tidak ada catatan audit yang cocok dengan filter'
          }
          description={
            logs.length === 0
              ? 'Setiap tindakan login, finalisasi dokumen, pencabutan, dan perubahan izin akan tercatat otomatis.'
              : 'Perluas rentang tanggal atau kosongkan filter pencarian untuk melihat catatan lainnya.'
          }
          action={
            logs.length > 0 ? (
              <Button variant="secondary" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Reset Filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <AuditTable embedded pageSize={10} entries={filteredLogs} />
      )}
    </Card>
  );
}
