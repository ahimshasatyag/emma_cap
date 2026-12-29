import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PDFDocument } from 'pdf-lib';
import {
  ArrowRight,
  Copy,
  FileArrowUp,
  FilePdf,
  Layout,
  MagnifyingGlass,
  Trash,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { fetchStamps } from '@/features/stamps/api/stampsApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { formatFileSize, validatePdfFile } from '@/lib/fileValidation';
import { uint8ArrayToBase64 } from '@/lib/pdfStamper';
import {
  createDocumentTemplate,
  deleteDocumentTemplate,
  duplicateDocumentTemplate,
  fetchDocumentTemplates,
} from '../api/templatesApi';
import { TemplatePagePreview } from '../components/TemplatePagePreview';
import { DocumentTemplatesSkeleton } from '../skeleton/DocumentTemplatesSkeleton';
import {
  DOCUMENT_TEMPLATE_CATEGORY_LABELS,
  type DocumentTemplate,
  type DocumentTemplateCategory,
} from '../types/template.types';

interface PendingUploadPdf {
  fileName: string;
  fileSize: number;
  bytes: Uint8Array;
  pageCount: number;
  pageWidth: number;
  pageHeight: number;
}

export function DocumentTemplatesPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [pendingUpload, setPendingUpload] = useState<PendingUploadPdf | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState<DocumentTemplateCategory>('SURAT_JALAN');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DocumentTemplate | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | DocumentTemplateCategory>('ALL');
  const debouncedSearch = useDebounce(search, 180);

  const { data: templates = [], isLoading: isTemplatesLoading } = useQuery({
    queryKey: ['document-templates'],
    queryFn: fetchDocumentTemplates,
  });

  const { data: stamps = [], isLoading: isStampsLoading } = useQuery({
    queryKey: ['stamps'],
    queryFn: fetchStamps,
  });

  const stampsById = useMemo(
    () => new Map(stamps.map((stamp) => [stamp.id, stamp])),
    [stamps],
  );

  const createMutation = useMutation({
    mutationFn: createDocumentTemplate,
    onSuccess: (saved) => {
      queryClient.setQueryData<DocumentTemplate[]>(['document-templates'], (prev) => [
        saved,
        ...(prev ?? []).filter((item) => item.id !== saved.id),
      ]);
      void queryClient.invalidateQueries({ queryKey: ['document-templates'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setPendingUpload(null);
      setUploadName('');
      setUploadDesc('');
      setUploadError('');
      setSearch('');
      setCategoryFilter('ALL');
      notify({
        tone: 'success',
        title: `Template "${saved.name}" berhasil diunggah`,
        description: 'Dokumen template kini siap digunakan pada Workspace Pembubuhan Cap.',
      });
    },
    onError: (err) => {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan template dokumen.',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDocumentTemplate,
    onSuccess: (deleted) => {
      queryClient.setQueryData<DocumentTemplate[]>(['document-templates'], (prev) =>
        (prev ?? []).filter((item) => item.id !== deleted.id),
      );
      void queryClient.invalidateQueries({ queryKey: ['document-templates'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setDeleteTarget(null);
      notify({
        tone: 'warning',
        title: `Template "${deleted.name}" telah dihapus`,
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal menghapus template dokumen',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateDocumentTemplate,
    onSuccess: (duplicated) => {
      queryClient.setQueryData<DocumentTemplate[]>(['document-templates'], (prev) => [
        duplicated,
        ...(prev ?? []).filter((item) => item.id !== duplicated.id),
      ]);
      void queryClient.invalidateQueries({ queryKey: ['document-templates'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      notify({
        tone: 'success',
        title: `Template "${duplicated.name}" berhasil diduplikasi`,
        description: `Kode baru ${duplicated.code} siap digunakan dengan ${duplicated.slots.length} posisi cap.`,
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal menduplikasi template dokumen',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const filteredTemplates = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== 'ALL' && tpl.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.code.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        (tpl.basePdfFileName?.toLowerCase().includes(q) ?? false) ||
        DOCUMENT_TEMPLATE_CATEGORY_LABELS[tpl.category].toLowerCase().includes(q)
      );
    });
  }, [templates, debouncedSearch, categoryFilter]);

  const handleSelectPdfFile = async (file: File) => {
    const validation = await validatePdfFile(file);
    if (!validation.valid) {
      notify({
        tone: 'danger',
        title: 'Berkas PDF tidak valid',
        description: validation.error ?? 'Pastikan berkas berformat PDF resmi.',
      });
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let pageCount = 1;
      let pageWidth = 595.28;
      let pageHeight = 841.89;

      try {
        const pdf = await PDFDocument.load(bytes);
        pageCount = Math.max(1, pdf.getPageCount());
        const firstPage = pdf.getPage(0);
        if (firstPage) {
          const size = firstPage.getSize();
          pageWidth = size.width;
          pageHeight = size.height;
        }
      } catch {
        // Tetap gunakan ukuran standar A4 jika metadata halaman gagal dibaca
      }

      const defaultName = file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
      setPendingUpload({
        fileName: file.name,
        fileSize: file.size,
        bytes,
        pageCount,
        pageWidth,
        pageHeight,
      });
      setUploadName(defaultName || 'Template Dokumen');
      setUploadCategory('SURAT_JALAN');
      setUploadDesc('');
      setUploadError('');
    } catch {
      notify({
        tone: 'danger',
        title: 'Gagal membaca berkas PDF',
        description: 'Silakan ulangi pemilihan berkas PDF.',
      });
    }
  };

  const handleConfirmUpload = async (event: FormEvent) => {
    event.preventDefault();
    if (!pendingUpload) return;
    if (uploadName.trim().length < 3) {
      setUploadError('Nama template minimal 3 karakter.');
      return;
    }
    setUploadError('');

    const basePdfBase64 =
      pendingUpload.bytes.byteLength <= 2_500_000
        ? uint8ArrayToBase64(pendingUpload.bytes)
        : undefined;

    await createMutation.mutateAsync({
      name: uploadName.trim(),
      category: uploadCategory,
      description: uploadDesc.trim(),
      pageWidth: pendingUpload.pageWidth,
      pageHeight: pendingUpload.pageHeight,
      pageCount: pendingUpload.pageCount,
      basePdfFileName: pendingUpload.fileName,
      basePdfBase64,
      slots: [],
    });
  };

  const isLoading = isTemplatesLoading || isStampsLoading;

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
              Template Dokumen
            </h1>
          </div>

          <div className="shrink-0">
            <input
              ref={uploadInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleSelectPdfFile(file);
                event.target.value = '';
              }}
            />
            <Button
              variant="primary"
              onClick={() => uploadInputRef.current?.click()}
              leftIcon={<FileArrowUp size={18} weight="bold" />}
            >
              Upload Dokumen
            </Button>
          </div>
        </div>

        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 sm:grid-cols-[1fr_210px] gap-3">
          <Input
            aria-label="Cari template dokumen"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari surat jalan, faktur pajak, nama berkas, atau kode..."
            leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
          />
          <Select
            aria-label="Filter jenis dokumen"
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value as 'ALL' | DocumentTemplateCategory)
            }
            options={[
              { value: 'ALL', label: 'Semua Jenis' },
              ...Object.entries(DOCUMENT_TEMPLATE_CATEGORY_LABELS).map(([val, lbl]) => ({
                value: val,
                label: lbl,
              })),
            ]}
          />
        </div>

        {isLoading ? (
          <DocumentTemplatesSkeleton cards={3} />
        ) : filteredTemplates.length === 0 ? (
          <EmptyState
            embedded
            icon={<Layout size={24} weight="regular" />}
            title={
              templates.length === 0
                ? 'Belum ada template dokumen tersimpan'
                : 'Tidak ada template yang cocok dengan pencarian'
            }
            description={
              templates.length === 0
                ? 'Unggah dokumen PDF rutin seperti surat jalan, faktur pajak, atau surat keterangan agar dapat langsung dipakai ulang.'
                : 'Ubah kata kunci pencarian atau pilih "Semua Jenis" untuk melihat template lainnya.'
            }
            action={
              templates.length === 0 ? (
                <Button
                  variant="primary"
                  onClick={() => uploadInputRef.current?.click()}
                  leftIcon={<FileArrowUp size={16} weight="bold" />}
                >
                  Upload Dokumen Pertama
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setCategoryFilter('ALL');
                  }}
                >
                  Reset Filter
                </Button>
              )
            }
          />
        ) : (
          <div className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-elevation-1/55 p-4 transition-colors hover:border-outline-variant"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-on-surface-variant">{tpl.code}</p>
                      <h2 className="mt-0.5 text-sm font-semibold text-on-surface truncate">
                        {tpl.name}
                      </h2>
                    </div>
                    <Badge tone="neutral">
                      {DOCUMENT_TEMPLATE_CATEGORY_LABELS[tpl.category]}
                    </Badge>
                  </div>

                  <TemplatePagePreview
                    pageWidth={tpl.pageWidth}
                    pageHeight={tpl.pageHeight}
                    slots={tpl.slots}
                    stampsById={stampsById}
                  />

                  {tpl.basePdfFileName && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface px-2.5 py-1.5 text-[11px] text-on-surface-variant">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <FilePdf size={13} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate font-mono">{tpl.basePdfFileName}</span>
                      </span>
                      {tpl.pageCount && (
                        <span className="shrink-0 font-mono text-[10px] tabular-nums">
                          {tpl.pageCount} hal.
                        </span>
                      )}
                    </div>
                  )}

                  {tpl.description && (
                    <p className="text-xs leading-relaxed text-on-surface-variant line-clamp-2">
                      {tpl.description}
                    </p>
                  )}

                  {tpl.slots.length > 0 && (
                    <ul className="space-y-1.5">
                      {tpl.slots.map((slot) => {
                        const stamp = stampsById.get(slot.stampId);
                        return (
                          <li
                            key={slot.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface px-2.5 py-1.5 text-xs"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: stamp?.inkColor ?? '#9E0B0F' }}
                                aria-hidden="true"
                              />
                              <span className="truncate font-medium text-on-surface">
                                {stamp?.name ?? 'Cap tidak tersedia'}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-on-surface-variant tabular-nums">
                              Hal.{slot.pageNumber} ({Math.round(slot.pdfRect.x)},{Math.round(slot.pdfRect.y)})
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/documents/new?templateId=${encodeURIComponent(tpl.id)}`)}
                    rightIcon={<ArrowRight size={14} weight="bold" />}
                  >
                    Gunakan Template
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={duplicateMutation.isPending}
                    onClick={() => duplicateMutation.mutate(tpl.id)}
                    aria-label={`Duplikasi template ${tpl.name}`}
                    title="Duplikasi template"
                    className="px-2.5"
                  >
                    <Copy size={14} weight="bold" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(tpl)}
                    aria-label={`Hapus template ${tpl.name}`}
                    title="Hapus template"
                    className="px-2.5"
                  >
                    <Trash size={14} weight="bold" aria-hidden="true" />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      {/* Dialog Upload Dokumen Template */}
      <Dialog
        open={Boolean(pendingUpload)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPendingUpload(null);
            setUploadError('');
          }
        }}
      >
        <DialogContent from="top" showCloseButton className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Simpan Template Dokumen</DialogTitle>
          </DialogHeader>

          {pendingUpload && (
            <form id="upload-template-form" onSubmit={handleConfirmUpload} className="space-y-3.5">
              {uploadError && (
                <p
                  role="alert"
                  className="rounded-lg border border-danger bg-danger-container px-3 py-2 text-xs font-medium text-on-danger-container"
                >
                  {uploadError}
                </p>
              )}

              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-elevation-1 px-3 py-2.5 text-xs">
                <FilePdf size={18} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-on-surface">{pendingUpload.fileName}</p>
                  <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {formatFileSize(pendingUpload.fileSize)} · {pendingUpload.pageCount} halaman
                  </p>
                </div>
              </div>

              <Input
                label="Nama Template"
                required
                value={uploadName}
                onChange={(event) => setUploadName(event.target.value)}
                placeholder="Contoh: Surat Jalan Gudang Pusat"
              />

              <Select
                label="Jenis Dokumen"
                value={uploadCategory}
                onChange={(event) =>
                  setUploadCategory(event.target.value as DocumentTemplateCategory)
                }
                options={Object.entries(DOCUMENT_TEMPLATE_CATEGORY_LABELS).map(([val, lbl]) => ({
                  value: val,
                  label: lbl,
                }))}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="upload-template-desc"
                  className="text-sm font-medium text-on-surface"
                >
                  Catatan
                </label>
                <textarea
                  id="upload-template-desc"
                  rows={3}
                  value={uploadDesc}
                  onChange={(event) => setUploadDesc(event.target.value)}
                  placeholder="Contoh: Template rutin pengiriman barang cabang"
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
                />
              </div>
            </form>
          )}

          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingUpload(null)}
              disabled={createMutation.isPending}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="upload-template-form"
              loading={createMutation.isPending}
            >
              Simpan Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Template */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleteTarget(null);
        }}
      >
        <DialogContent from="top" showCloseButton className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus Template Dokumen?</DialogTitle>
            <DialogDescription>
              Template{' '}
              <span className="font-medium text-on-surface">{deleteTarget?.name}</span> akan dihapus
              dari daftar template dokumen. Dokumen yang sebelumnya sudah dicap tetap berstatus VALID.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMutation.isPending}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleteMutation.isPending}
              onClick={() => {
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              Ya, Hapus Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
