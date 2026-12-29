import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowsClockwise,
  CheckCircle,
  DownloadSimple,
  FilePlus,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  ShieldCheck,
} from '@phosphor-icons/react';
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
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchStamps } from '@/features/stamps/api/stampsApi';
import {
  createDocumentTemplate,
  fetchDocumentTemplates,
} from '@/features/templates/api/templatesApi';
import {
  DOCUMENT_TEMPLATE_CATEGORY_LABELS,
  type DocumentTemplate,
  type DocumentTemplateCategory,
} from '@/features/templates/types/template.types';
import { useNavigationGuard } from '@/hooks/useNavigationGuard';
import { useToast } from '@/hooks/useToast';
import type { PageDimensions } from '@/lib/coords';
import { formatFileSize } from '@/lib/fileValidation';
import {
  finalizeDocument,
  triggerStampedPdfDownload,
} from '../api/documentsApi';
import { FileDropzone } from '../components/FileDropzone';
import { FinalizeModal } from '../components/FinalizeModal';
import { PageThumbnails } from '../components/PageThumbnails';
import { PdfViewerCanvas } from '../components/PdfViewerCanvas';
import { StampToolbox } from '../components/StampToolbox';
import { PdfWorkspaceSkeleton } from '../skeleton/PdfWorkspaceSkeleton';
import { usePdfDocument } from '../hooks/usePdfDocument';
import { useStampPlacement } from '../hooks/useStampPlacement';
import type { StampedDocumentRecord } from '../types/document.types';

export function NewDocumentPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const { setNavigationGuard } = useNavigationGuard();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const templateParamId = searchParams.get('templateId');

  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    bytes: Uint8Array;
    size: number;
  } | null>(null);
  const [zoom, setZoom] = useState(1.05);
  const [canvasSize, setCanvasSize] = useState<PageDimensions>({ width: 0, height: 0 });
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [finalizedRecord, setFinalizedRecord] = useState<StampedDocumentRecord | null>(null);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateCategory, setTemplateCategory] = useState<DocumentTemplateCategory>('SURAT_JALAN');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateError, setTemplateError] = useState('');
  const [pendingLeaveAction, setPendingLeaveAction] = useState<{
    kind: 'replace-pdf' | 'navigate';
    proceed: () => void;
  } | null>(null);
  const autoAppliedFileRef = useRef<Uint8Array | null>(null);

  const { data: allStamps = [] } = useQuery({
    queryKey: ['stamps'],
    queryFn: fetchStamps,
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['document-templates'],
    queryFn: fetchDocumentTemplates,
  });

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => tpl.id === templateParamId) ?? null,
    [templates, templateParamId],
  );

  const permittedStamps = useMemo(() => {
    if (!user) return [];
    return allStamps.filter(
      (stamp) =>
        stamp.active &&
        (user.role === 'OWNER' || user.allowedStampIds.includes(stamp.id)),
    );
  }, [allStamps, user]);

  const {
    pdfDoc,
    pageCount,
    currentPage,
    setCurrentPage,
    pageDimensions,
    isLoading: isPdfLoading,
    error: pdfError,
  } = usePdfDocument(uploadedFile?.bytes ?? null);

  const placementState = useStampPlacement(currentPage, pageDimensions, canvasSize);

  const stampCountsByPage = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const item of placementState.placements) {
      counts[item.pageNumber] = (counts[item.pageNumber] ?? 0) + 1;
    }
    return counts;
  }, [placementState.placements]);

  const handleCanvasSizeChange = useCallback((size: PageDimensions) => {
    setCanvasSize((prev) =>
      prev.width === size.width && prev.height === size.height ? prev : size,
    );
  }, []);

  const finalizeMutation = useMutation({
    mutationFn: finalizeDocument,
    onSuccess: (record) => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setFinalizeOpen(false);
      setFinalizedRecord(record);
      notify({
        tone: 'success',
        title: `Dokumen ${record.documentNumber} berhasil difinalisasi`,
        description: 'Cap dan kode verifikasi telah disematkan serta dicatat di audit log.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Finalisasi gagal',
        description: err instanceof Error ? err.message : 'Gagal menyematkan cap ke dokumen PDF.',
      });
    },
  });

  const handleResetWorkspace = useCallback(() => {
    setUploadedFile(null);
    setFinalizedRecord(null);
    autoAppliedFileRef.current = null;
    placementState.clearPlacements();
  }, [placementState]);

  const handleApplyTemplate = useCallback(
    (template: DocumentTemplate, dynamicText?: string) => {
      setSearchParams({ templateId: template.id }, { replace: true });
      if (template.slots.length === 0) {
        notify({
          tone: 'info',
          title: `Template "${template.name}" dibuka`,
          description: 'Silakan tempatkan cap pada kanvas lalu simpan posisi bila ingin dijadikan tata letak rutin.',
        });
        return;
      }

      const todayIso = dynamicText ?? new Date().toISOString().slice(0, 10);
      const result = placementState.applyTemplate(
        template,
        permittedStamps,
        pageCount || 1,
        todayIso,
      );
      if (result.appliedCount > 0) {
        notify({
          tone: result.skippedCount > 0 ? 'warning' : 'success',
          title: `Template "${template.name}" diterapkan`,
          description:
            result.skippedCount > 0
              ? `${result.appliedCount} cap dipasang otomatis (${result.skippedCount} cap dilewati karena tidak aktif atau tidak diizinkan).`
              : `${result.appliedCount} posisi cap langsung ditempatkan sesuai tata letak tersimpan.`,
        });
      } else {
        notify({
          tone: 'warning',
          title: 'Tidak ada cap template yang dapat diterapkan',
          description: 'Master cap pada template ini tidak aktif atau belum diizinkan untuk akun Anda.',
        });
      }
    },
    [notify, pageCount, permittedStamps, placementState, setSearchParams],
  );

  // Terapkan template secara otomatis begitu PDF selesai dimuat jika datang dari menu Template Dokumen
  useEffect(() => {
    if (
      !uploadedFile ||
      !pdfDoc ||
      !selectedTemplate ||
      permittedStamps.length === 0 ||
      autoAppliedFileRef.current === uploadedFile.bytes
    ) {
      return;
    }
    autoAppliedFileRef.current = uploadedFile.bytes;
    const timer = window.setTimeout(() => {
      handleApplyTemplate(selectedTemplate);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [uploadedFile, pdfDoc, selectedTemplate, permittedStamps.length, handleApplyTemplate]);

  const saveTemplateMutation = useMutation({
    mutationFn: createDocumentTemplate,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['document-templates'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setSearchParams({ templateId: created.id }, { replace: true });
      setSaveTemplateOpen(false);
      setTemplateName('');
      setTemplateDesc('');
      setTemplateError('');
      notify({
        tone: 'success',
        title: `Template "${created.name}" berhasil disimpan`,
        description: 'Tata letak posisi cap kini tersedia di menu Template Dokumen.',
      });
    },
    onError: (err) => {
      setTemplateError(
        err instanceof Error ? err.message : 'Gagal menyimpan template dokumen.',
      );
    },
  });

  const handleSaveCurrentLayout = async (event: FormEvent) => {
    event.preventDefault();
    if (templateName.trim().length < 3) {
      setTemplateError('Nama template minimal 3 karakter.');
      return;
    }
    const stampSlots = placementState.placements
      .filter((item) => item.kind === 'stamp' && item.stampId)
      .map((item) => ({
        id: `slot-${item.id}`,
        stampId: item.stampId as string,
        pageNumber: item.pageNumber,
        pdfRect: item.pdfRect,
        rotation: item.rotation,
        opacity: item.opacity,
      }));
    if (stampSlots.length === 0) {
      setTemplateError('Minimal 1 elemen cap diperlukan untuk menyimpan template.');
      return;
    }
    setTemplateError('');
    await saveTemplateMutation.mutateAsync({
      name: templateName.trim(),
      category: templateCategory,
      description: templateDesc.trim(),
      pageWidth: pageDimensions.width,
      pageHeight: pageDimensions.height,
      slots: stampSlots,
    });
  };

  const hasActiveDocument = Boolean(uploadedFile && !finalizedRecord);

  useEffect(() => {
    if (!hasActiveDocument) {
      setNavigationGuard(null);
      return;
    }

    setNavigationGuard((proceed) => {
      setPendingLeaveAction({ kind: 'navigate', proceed });
      return true;
    });

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      setNavigationGuard(null);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasActiveDocument, setNavigationGuard]);

  const handleRequestReplacePdf = () => {
    if (hasActiveDocument) {
      setPendingLeaveAction({
        kind: 'replace-pdf',
        proceed: handleResetWorkspace,
      });
      return;
    }
    handleResetWorkspace();
  };

  const handleRequestBack = () => {
    if (hasActiveDocument) {
      setPendingLeaveAction({
        kind: 'navigate',
        proceed: () => navigate('/documents'),
      });
      return;
    }
    navigate('/documents');
  };

  const handleConfirmLeave = () => {
    if (!pendingLeaveAction) return;
    const action = pendingLeaveAction;
    setPendingLeaveAction(null);
    setNavigationGuard(null);
    action.proceed();
  };

  if (finalizedRecord) {
    return (
      <div className="px-4 py-8 lg:px-8 max-w-3xl mx-auto space-y-6">
        <Card padding="lg" className="space-y-5">
          <div>
            <Link
              to="/documents"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2 transition-colors"
            >
              <ArrowLeft size={14} weight="bold" aria-hidden="true" />
              <span>Kembali</span>
            </Link>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success-container text-on-success-container">
              <CheckCircle size={24} weight="fill" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold text-on-surface">
                Dokumen Bercap Berhasil Diterbitkan
              </h1>
              <p className="text-sm text-on-surface-variant">
                Kode dokumen dan verifikasi telah dikunci secara permanen ke audit log.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border bg-elevation-1 p-4 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Nomor Dokumen</dt>
              <dd className="mt-0.5 font-mono font-semibold text-on-surface">
                {finalizedRecord.documentNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Token Verifikasi</dt>
              <dd className="mt-0.5 font-mono text-on-surface">{finalizedRecord.verifyToken}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-on-surface-variant">Sidik Jari SHA-256</dt>
              <dd className="mt-0.5 font-mono text-xs text-on-surface break-all select-all">
                {finalizedRecord.sha256}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            {finalizedRecord.localPdfBase64 && (
              <Button
                variant="primary"
                onClick={() => triggerStampedPdfDownload(finalizedRecord)}
                leftIcon={<DownloadSimple size={18} weight="bold" />}
              >
                Unduh PDF Bercap
              </Button>
            )}
            <Link to={`/documents/verify/${finalizedRecord.verifyToken}`}>
              <Button variant="secondary" leftIcon={<ShieldCheck size={18} weight="regular" />}>
                Buka Detail Verifikasi
              </Button>
            </Link>
            <Button
              variant="ghost"
              onClick={handleResetWorkspace}
              leftIcon={<FilePlus size={18} weight="regular" />}
            >
              Bubuhkan Dokumen Lain
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!uploadedFile) {
    return (
      <div className="max-w-7xl mx-auto py-3">
        <Card padding="none" className="overflow-hidden">
          <div className="px-6 pt-5">
            <Link
              to="/documents"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2 transition-colors"
            >
              <ArrowLeft size={14} weight="bold" aria-hidden="true" />
              <span>Kembali</span>
            </Link>
          </div>

          <div className="p-6 pt-4">
            <FileDropzone
              embedded
              templates={templates}
              stamps={allStamps}
              selectedTemplate={selectedTemplate}
              canManageTemplates={user?.role === 'OWNER'}
              onSelectTemplate={(template) => {
                setSearchParams(
                  template ? { templateId: template.id } : {},
                  { replace: true },
                );
              }}
              onFileAccepted={(file) => {
                placementState.clearPlacements();
                autoAppliedFileRef.current = null;
                setUploadedFile(file);
              }}
            />
          </div>
        </Card>
      </div>
    );
  }

  const defaultDocTitle = uploadedFile.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');

  return (
    <Card
      padding="none"
      className="flex flex-col min-h-[calc(100vh-5.75rem)] rounded-[20px] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5 lg:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRequestBack}
            leftIcon={<ArrowLeft size={14} weight="bold" />}
          >
            Kembali
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRequestReplacePdf}
            leftIcon={<ArrowsClockwise size={15} weight="bold" />}
          >
            Ganti PDF
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-on-surface">
              {uploadedFile.name}
            </h1>
            <p className="text-xs font-mono text-on-surface-variant tabular-nums">
              {formatFileSize(uploadedFile.size)} | Hal. {currentPage}/{pageCount || 1}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Perkecil tampilan PDF"
            onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-on-surface hover:bg-elevation-2"
          >
            <MagnifyingGlassMinus size={16} weight="regular" aria-hidden="true" />
          </button>
          <span className="min-w-[54px] text-center font-mono text-xs text-on-surface tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Perbesar tampilan PDF"
            onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.15) * 100) / 100))}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-on-surface hover:bg-elevation-2"
          >
            <MagnifyingGlassPlus size={16} weight="regular" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isPdfLoading && <PdfWorkspaceSkeleton />}

      {pdfError && (
        <div className="p-6 max-w-xl mx-auto space-y-3 text-center">
          <p className="text-sm font-medium text-danger">{pdfError}</p>
          <Button variant="secondary" onClick={handleResetWorkspace}>
            Pilih Berkas PDF
          </Button>
        </div>
      )}

      {!isPdfLoading && !pdfError && pdfDoc && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <PageThumbnails
            pdfDoc={pdfDoc}
            pageCount={pageCount}
            currentPage={currentPage}
            stampCountsByPage={stampCountsByPage}
            onSelectPage={(page) => {
              setCurrentPage(page);
              placementState.setSelectedId(null);
            }}
          />

          <PdfViewerCanvas
            pdfDoc={pdfDoc}
            pageNumber={currentPage}
            zoom={zoom}
            canvasSize={canvasSize}
            onCanvasSizeChange={handleCanvasSizeChange}
            placements={placementState.pagePlacements}
            selectedId={placementState.selectedId}
            getScreenRect={placementState.getScreenRect}
            onSelectPlacement={placementState.setSelectedId}
            onUpdateScreenRect={placementState.updateScreenRect}
            onRemovePlacement={placementState.removePlacement}
          />

          <StampToolbox
            permittedStamps={permittedStamps}
            selectedPlacement={placementState.selectedPlacement}
            totalPlacements={placementState.placements.length}
            canSaveTemplate={user?.role === 'OWNER'}
            onAddStamp={placementState.addStamp}
            onOpenSaveTemplate={() => {
              setTemplateName(defaultDocTitle);
              setTemplateDesc('');
              setTemplateError('');
              setSaveTemplateOpen(true);
            }}
            onUpdatePdfRect={placementState.updatePdfRect}
            onUpdateProps={placementState.updateItemProps}
            onRemovePlacement={placementState.removePlacement}
            onOpenFinalize={() => setFinalizeOpen(true)}
          />
        </div>
      )}

      <FinalizeModal
        open={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        defaultTitle={defaultDocTitle}
        fileName={uploadedFile.name}
        pageCount={pageCount}
        placements={placementState.placements}
        loading={finalizeMutation.isPending}
        onConfirm={async (title) => {
          await finalizeMutation.mutateAsync({
            title,
            fileName: uploadedFile.name,
            pageCount,
            sourcePdfBytes: uploadedFile.bytes,
            placements: placementState.placements,
          });
        }}
      />

      <Dialog
        open={saveTemplateOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setSaveTemplateOpen(false);
            setTemplateError('');
          }
        }}
      >
        <DialogContent from="top" showCloseButton className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Simpan Posisi sebagai Template</DialogTitle>
            <DialogDescription>
              Simpan tata letak {placementState.placements.length} posisi cap saat ini agar dapat langsung dipakai ulang pada dokumen rutin serupa.
            </DialogDescription>
          </DialogHeader>

          <form id="save-layout-template-form" onSubmit={handleSaveCurrentLayout} className="space-y-3.5">
            {templateError && (
              <p
                role="alert"
                className="rounded-lg border border-danger bg-danger-container px-3 py-2 text-xs font-medium text-on-danger-container"
              >
                {templateError}
              </p>
            )}
            <Input
              label="Nama Template"
              required
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              placeholder="Contoh: Surat Jalan Pengiriman"
            />
            <Select
              label="Jenis Dokumen"
              value={templateCategory}
              onChange={(event) =>
                setTemplateCategory(event.target.value as DocumentTemplateCategory)
              }
              options={Object.entries(DOCUMENT_TEMPLATE_CATEGORY_LABELS).map(([val, lbl]) => ({
                value: val,
                label: lbl,
              }))}
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="save-template-desc"
                className="text-sm font-medium text-on-surface"
              >
                Catatan
              </label>
              <textarea
                id="save-template-desc"
                rows={3}
                value={templateDesc}
                onChange={(event) => setTemplateDesc(event.target.value)}
                placeholder="Contoh: Cap resmi di kolom tanda tangan kanan bawah"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
              />
            </div>
          </form>

          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSaveTemplateOpen(false)}
              disabled={saveTemplateMutation.isPending}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="save-layout-template-form"
              loading={saveTemplateMutation.isPending}
            >
              Simpan Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingLeaveAction)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingLeaveAction(null);
        }}
      >
        <DialogContent from="top" showCloseButton className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {pendingLeaveAction?.kind === 'replace-pdf'
                ? 'Ganti Dokumen PDF?'
                : 'Tinggalkan Workspace?'}
            </DialogTitle>
            <DialogDescription>
              {placementState.placements.length > 0 ? (
                <>
                  Anda sudah menempatkan{' '}
                  <span className="font-mono font-semibold text-on-surface tabular-nums">
                    {placementState.placements.length}
                  </span>{' '}
                  elemen cap pada{' '}
                  <span className="font-medium text-on-surface">{uploadedFile.name}</span>{' '}
                  yang belum difinalisasi. Jika dilanjutkan, seluruh posisi cap yang belum disimpan akan hilang.
                </>
              ) : (
                <>
                  Dokumen{' '}
                  <span className="font-medium text-on-surface">{uploadedFile.name}</span>{' '}
                  sedang terbuka di workspace dan belum difinalisasi. Jika dilanjutkan, berkas yang sudah dipilih akan ditutup dari workspace.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingLeaveAction(null)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmLeave}
            >
              {pendingLeaveAction?.kind === 'replace-pdf'
                ? 'Ya, Ganti PDF'
                : 'Ya, Pindah Halaman'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
