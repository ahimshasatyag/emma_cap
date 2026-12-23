import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  SealCheck,
  UsersThree,
  WarningOctagon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { fetchDashboardSummary } from '../api/dashboardApi';
import { StatCard } from '../components/StatCard';
import { RecentActivityList } from '../components/RecentActivityList';
import { CalendarScheduleCard } from '../components/CalendarScheduleCard';
import { RevokedAlertsCard } from '../components/RevokedAlertsCard';
import { DashboardSkeleton } from '../skeleton/DashboardSkeleton';

export function DashboardPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: fetchDashboardSummary,
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError || !data) {
    return (
      <Card padding="lg" className="space-y-3">
        <h1 className="text-xl font-semibold text-on-background">Dashboard gagal dimuat</h1>
        <p className="text-sm text-on-surface-variant">
          Terjadi kendala saat mengambil data ringkasan operasional. Coba muat ulang halaman.
        </p>
        <div>
          <Button variant="secondary" onClick={() => void refetch()}>
            Muat Ulang Data
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">

      <section aria-label="Ringkasan metrik langsung" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Dokumen Valid Aktif"
          value={data.validDocumentsCount}
          helperText="Dokumen PDF terverifikasi dan berlaku"
          icon={<CheckCircle size={20} weight="fill" />}
          tone="success"
          prominent
        />
        <StatCard
          label="Dokumen Dicabut"
          value={data.revokedDocumentsCount}
          helperText={
            data.revokedDocumentsCount > 0
              ? 'Ditandai DICABUT pada halaman verifikasi QR'
              : 'Tidak ada dokumen yang dicabut'
          }
          icon={<WarningOctagon size={20} weight="fill" />}
          tone={data.revokedDocumentsCount > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Master Cap Aktif"
          value={`${data.activeStampsCount} / ${data.totalStampsCount}`}
          helperText="Tersedia untuk pembubuhan sesuai izin staf"
          icon={<SealCheck size={20} weight="regular" />}
          tone="primary"
        />
        <StatCard
          label="Akun Staf Aktif"
          value={data.activeUsersCount}
          helperText="Akun dengan akses login aktif"
          icon={<UsersThree size={20} weight="regular" />}
          tone="default"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <RecentActivityList entries={data.recentActivities} />
        </div>

        <div className="space-y-4">
          <CalendarScheduleCard documents={data.documents} />

          <RevokedAlertsCard
            alerts={data.revokedAlerts}
            totalRevokedCount={data.revokedDocumentsCount}
          />

          <Card padding="md" className="space-y-3">
            <h2 className="text-base font-semibold text-on-surface">Kelola</h2>
            <div className="flex flex-col gap-2 pt-1">
              <Link
                to="/stamps"
                className="flex min-h-10 items-center justify-between rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-on-surface hover:bg-elevation-2 transition-colors"
              >
                <span>Kelola Master Cap</span>
                <span className="text-xs font-mono text-on-surface-variant">
                  {data.activeStampsCount} aktif
                </span>
              </Link>
              <Link
                to="/users"
                className="flex min-h-10 items-center justify-between rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-on-surface hover:bg-elevation-2 transition-colors"
              >
                <span>Atur Izin Cap Staf</span>
                <span className="text-xs font-mono text-on-surface-variant">
                  {data.activeUsersCount} akun
                </span>
              </Link>
              <Link
                to="/documents"
                className="flex min-h-10 items-center justify-between rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-on-surface hover:bg-elevation-2 transition-colors"
              >
                <span>Riwayat Dokumen Bercap</span>
                <span className="text-xs font-mono text-on-surface-variant">
                  {data.validDocumentsCount + data.revokedDocumentsCount} berkas
                </span>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
