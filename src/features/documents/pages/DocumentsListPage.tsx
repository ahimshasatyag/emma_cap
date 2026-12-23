import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePlus, Files, MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import {
  fetchDocuments,
  revokeDocument,
  triggerStampedPdfDownload,
} from '../api/documentsApi';
import { DocumentTable } from '../components/DocumentTable';
import { RevokeModal } from '../components/RevokeModal';
import { DocumentsListSkeleton } from '../skeleton/DocumentsListSkeleton';
import type { StampedDocumentRecord } from '../types/document.types';

export function DocumentsListPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [revokeTarget, setRevokeTarget] = useState<StampedDocumentRecord | null>(null);
  const debouncedSearch = useDebounce(search, 200);

  const { data: documents = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['documents'],
    queryFn: fetchDocuments,
  });

  const revokeMutation = useMutation({
    mutationFn: revokeDocument,
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setRevokeTarget(null);
      notify({
        tone: 'warning',
        title: `Dokumen ${updated.documentNumber} telah dicabut`,
        description: 'Status publik pada halaman verifikasi QR kini menampilkan DICABUT.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal mencabut dokumen',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const filteredDocuments = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return documents.filter((doc) => {
      if (statusFilter !== 'ALL' && doc.status !== statusFilter) return false;
      if (!query) return true;
      return (
        doc.title.toLowerCase().includes(query) ||
        doc.documentNumber.toLowerCase().includes(query) ||
        doc.verifyToken.toLowerCase().includes(query) ||
        doc.sha256.toLowerCase().includes(query)
      );
    });
  }, [documents, debouncedSearch, statusFilter]);

  const handleDownload = (doc: StampedDocumentRecord) => {
    const ok = triggerStampedPdfDownload(doc);
    if (!ok) {
      notify({
        tone: 'warning',
        title: 'Salinan PDF lokal tidak tersimpan',
        description: 'Gunakan server backend agar seluruh arsip PDF dapat diunduh ulang kapan saja.',
      });
    }
  };

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
              Riwayat Dokumen Bercap
            </h1>
            <p className="text-sm text-on-surface-variant">
              Telusuri dokumen yang telah difinalisasi, unduh berkas bercap, atau periksa status verifikasi QR.
            </p>
          </div>

          <Link to="/documents/new" className="shrink-0">
            <Button variant="primary" leftIcon={<FilePlus size={18} weight="bold" />}>
              Bubuhkan Cap Baru
            </Button>
          </Link>
        </div>

        <div className="px-5 py-3 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3">
            <Input
              label="Cari Dokumen"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nomor dokumen, judul, token QR, atau potongan SHA-256"
              leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
            />
            <Select
              label="Filter Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'VALID', label: 'Valid' },
                { value: 'PENDING', label: 'Pending' },
                { value: 'REVOKED', label: 'Dicabut' },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <DocumentsListSkeleton rows={5} />
        ) : isError ? (
          <div className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-on-surface">Gagal memuat daftar dokumen</h2>
            <p className="text-sm text-on-surface-variant">
              Tidak dapat mengambil riwayat dokumen saat ini.
            </p>
            <Button variant="secondary" onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <EmptyState
            embedded
            icon={<Files size={24} weight="regular" />}
            title={
              documents.length === 0
                ? 'Belum ada dokumen yang dibubuhi cap'
                : 'Tidak ada dokumen yang cocok dengan pencarian'
            }
            description={
              documents.length === 0
                ? 'Unggah dokumen PDF atau buat PDF contoh di workspace pembubuhan cap untuk menerbitkan dokumen resmi pertama Anda.'
                : 'Ubah kata kunci pencarian atau pilih status "Semua Status" untuk menampilkan dokumen lain.'
            }
            action={
              documents.length === 0 ? (
                <Link to="/documents/new">
                  <Button variant="primary" leftIcon={<FilePlus size={16} weight="bold" />}>
                    Buka Workspace Pembubuhan Cap
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                  }}
                >
                  Reset Pencarian
                </Button>
              )
            }
          />
        ) : (
          <DocumentTable
            embedded
            documents={filteredDocuments}
            userRole={user?.role ?? 'OPERATOR'}
            onDownload={handleDownload}
            onRequestRevoke={setRevokeTarget}
          />
        )}
      </Card>

      <RevokeModal
        document={revokeTarget}
        loading={revokeMutation.isPending}
        onClose={() => setRevokeTarget(null)}
        onConfirmRevoke={async (documentId, reason) => {
          await revokeMutation.mutateAsync({ documentId, reason });
        }}
      />
    </>
  );
}
