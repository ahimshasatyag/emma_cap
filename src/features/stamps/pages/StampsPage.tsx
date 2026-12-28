import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MagnifyingGlass,
  PencilSimpleLine,
  Plus,
  SealCheck,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import {
  createStamp,
  deleteStamp,
  fetchStamps,
  toggleStampActive,
} from '../api/stampsApi';
import { StampBuilderForm } from '../components/StampBuilderForm';
import { StampCard } from '../components/StampCard';
import { StampsSkeleton } from '../skeleton/StampsSkeleton';
import type { StampTemplate } from '../types/stamp.types';

type StampsTab = 'catalog' | 'builder';

export function StampsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<StampsTab>('catalog');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [toggleTarget, setToggleTarget] = useState<StampTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StampTemplate | null>(null);
  const debouncedSearch = useDebounce(search, 180);

  const { data: stamps = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['stamps'],
    queryFn: fetchStamps,
  });

  const createMutation = useMutation({
    mutationFn: createStamp,
    onSuccess: (created) => {
      queryClient.setQueryData<StampTemplate[]>(['stamps'], (prev) => {
        const list = prev ?? [];
        return [created, ...list.filter((item) => item.id !== created.id)];
      });
      void queryClient.invalidateQueries({ queryKey: ['stamps'] });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setSearch('');
      setStatusFilter('ALL');
      setActiveTab('catalog');
      notify({
        tone: 'success',
        title: `Master cap ${created.code} berhasil disimpan`,
        description: 'Cap kini tersedia pada daftar master cap dan matriks izin staf.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal menyimpan master cap',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan cap baru.',
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, nextActive, reason }: { id: string; nextActive: boolean; reason?: string }) =>
      toggleStampActive(id, nextActive, reason),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['stamps'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setToggleTarget(null);
      notify({
        tone: updated.active ? 'success' : 'warning',
        title: updated.active
          ? `Cap ${updated.code} diaktifkan kembali`
          : `Cap ${updated.code} dinonaktifkan`,
        description: updated.active
          ? 'Cap kembali muncul pada toolbox staf yang memiliki izin.'
          : 'Cap tidak dapat dipakai untuk dokumen baru, namun dokumen lama tetap valid.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => deleteStamp(id, reason),
    onSuccess: (deleted) => {
      queryClient.setQueryData<StampTemplate[]>(['stamps'], (prev) =>
        (prev ?? []).filter((item) => item.id !== deleted.id),
      );
      void queryClient.invalidateQueries({ queryKey: ['stamps'] });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setDeleteTarget(null);
      notify({
        tone: 'warning',
        title: `Master cap ${deleted.code} telah dihapus`,
        description: 'Master cap dihapus dari katalog dan izin staf, sementara dokumen lama tetap valid.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal menghapus master cap',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus master cap.',
      });
    },
  });

  const filteredStamps = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return stamps.filter((stamp) => {
      if (statusFilter === 'ACTIVE' && !stamp.active) return false;
      if (statusFilter === 'INACTIVE' && stamp.active) return false;
      if (!q) return true;
      return (
        stamp.name.toLowerCase().includes(q) ||
        stamp.code.toLowerCase().includes(q) ||
        stamp.organizationLine.toLowerCase().includes(q)
      );
    });
  }, [stamps, debouncedSearch, statusFilter]);

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
              Master Cap Organisasi
            </h1>
          </div>
        </div>

        <div className="px-5 py-3 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Tampilan master cap"
            className="inline-flex items-center rounded-xl border border-border bg-elevation-1 p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'catalog'}
              onClick={() => setActiveTab('catalog')}
              className={cn(
                'inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors',
                activeTab === 'catalog'
                  ? 'bg-surface text-on-surface shadow-xs ring-1 ring-border'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              <SealCheck size={15} weight="regular" aria-hidden="true" />
              <span>Daftar Master Cap ({stamps.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'builder'}
              onClick={() => setActiveTab('builder')}
              className={cn(
                'inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors',
                activeTab === 'builder'
                  ? 'bg-surface text-on-surface shadow-xs ring-1 ring-border'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              <PencilSimpleLine size={15} weight="regular" aria-hidden="true" />
              <span>Stamp Builder</span>
            </button>
          </div>

          {activeTab === 'catalog' && (
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-2.5 w-full lg:w-auto lg:min-w-[420px]">
              <Input
                aria-label="Cari master cap"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari kode, nama cap, atau unit..."
                leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
              />
              <Select
                aria-label="Filter status cap"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                }
                options={[
                  { value: 'ALL', label: 'Semua Status' },
                  { value: 'ACTIVE', label: 'Aktif' },
                  { value: 'INACTIVE', label: 'Nonaktif' },
                ]}
              />
            </div>
          )}
        </div>

        {activeTab === 'builder' ? (
          <StampBuilderForm
            embedded
            loading={createMutation.isPending}
            onCreate={async (payload) => {
              await createMutation.mutateAsync(payload);
            }}
          />
        ) : isLoading ? (
          <StampsSkeleton cards={6} />
        ) : isError ? (
          <div className="p-6 space-y-3">
            <p className="text-sm text-danger">Gagal memuat daftar master cap.</p>
            <Button variant="secondary" onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          </div>
        ) : filteredStamps.length === 0 ? (
          <EmptyState
            embedded
            icon={<SealCheck size={24} weight="regular" />}
            title={
              stamps.length === 0
                ? 'Belum ada master cap terdaftar'
                : 'Tidak ada master cap yang cocok dengan filter'
            }
            description={
              stamps.length === 0
                ? 'Buka tab Stamp Builder untuk merancang template cap resmi pertama organisasi Anda.'
                : 'Ubah kata kunci pencarian atau pilih "Semua Status" untuk menampilkan cap lainnya.'
            }
            action={
              stamps.length === 0 ? (
                <Button
                  variant="primary"
                  onClick={() => setActiveTab('builder')}
                  leftIcon={<Plus size={16} weight="bold" />}
                >
                  Buat Cap Pertama
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                  }}
                >
                  Reset Filter
                </Button>
              )
            }
          />
        ) : (
          <div className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredStamps.map((stamp) => (
              <StampCard
                key={stamp.id}
                stamp={stamp}
                onRequestToggle={(target) => setToggleTarget(target)}
                onRequestDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        tone={toggleTarget?.active ? 'danger' : 'primary'}
        title={
          toggleTarget?.active
            ? `Nonaktifkan ${toggleTarget.name}?`
            : `Aktifkan Kembali ${toggleTarget?.name ?? ''}?`
        }
        description={
          toggleTarget?.active
            ? 'Staf tidak lagi dapat memilih cap ini untuk dokumen baru. Dokumen yang sebelumnya sudah dibubuhi cap ini tetap berstatus VALID.'
            : 'Master cap ini akan kembali tersedia untuk seluruh staf yang memiliki izin akses.'
        }
        confirmLabel={toggleTarget?.active ? 'Nonaktifkan Cap' : 'Aktifkan Cap'}
        requireReason={Boolean(toggleTarget?.active)}
        reasonLabel="Alasan Penonaktifan"
        reasonPlaceholder="Contoh: Pergantian struktur cap atau masa berlaku cap telah berakhir"
        loading={toggleMutation.isPending}
        onConfirm={async (reason) => {
          if (!toggleTarget) return;
          await toggleMutation.mutateAsync({
            id: toggleTarget.id,
            nextActive: !toggleTarget.active,
            reason,
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        tone="danger"
        title={`Hapus ${deleteTarget?.name ?? 'Master Cap'}?`}
        description="Master cap ini akan dihapus permanen dari daftar dan dicabut dari izin seluruh staf. Dokumen yang sebelumnya sudah dibubuhi cap ini tetap berstatus VALID."
        confirmLabel="Hapus Cap"
        requireReason
        reasonLabel="Alasan Penghapusan"
        reasonPlaceholder="Contoh: Master cap duplikat atau tidak lagi digunakan organisasi"
        loading={deleteMutation.isPending}
        onConfirm={async (reason) => {
          if (!deleteTarget) return;
          await deleteMutation.mutateAsync({
            id: deleteTarget.id,
            reason,
          });
        }}
      />
    </>
  );
}
