import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  FileArrowUp,
  FilePdf,
  Layout,
  MagnifyingGlass,
  X,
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
import { getMaxUploadMb, validatePdfFile } from '@/lib/fileValidation';
import { base64ToUint8Array, createTemplatePdfBytes } from '@/lib/pdfStamper';
import { cn } from '@/lib/cn';
import type { StampTemplate } from '@/features/stamps/types/stamp.types';
import {
  DOCUMENT_TEMPLATE_CATEGORY_LABELS,
  type DocumentTemplate,
} from '@/features/templates/types/template.types';

export interface FileDropzoneProps {
  onFileAccepted: (file: { name: string; bytes: Uint8Array; size: number }) => void;
  templates?: DocumentTemplate[];
  stamps?: StampTemplate[];
  selectedTemplate?: DocumentTemplate | null;
  canManageTemplates?: boolean;
  onSelectTemplate?: (template: DocumentTemplate | null) => void;
  embedded?: boolean;
}

function MiniA4Thumb({
  template,
  stampsById,
}: {
  template: DocumentTemplate;
  stampsById: Map<string, StampTemplate>;
}) {
  const safeW = template.pageWidth > 0 ? template.pageWidth : 595.28;
  const safeH = template.pageHeight > 0 ? template.pageHeight : 841.89;

  return (
    <div
      aria-hidden="true"
      className="relative w-11 aspect-[595/842] shrink-0 rounded-[3px] border border-black/15 bg-white shadow-xs overflow-hidden"
    >
      <div className="absolute inset-x-1.5 top-1.5 space-y-1 opacity-30">
        <div className="h-[2px] w-5 rounded-full bg-zinc-400" />
        <div className="h-[1px] w-full bg-zinc-300" />
        <div className="h-[1px] w-4/5 bg-zinc-300" />
      </div>
      {template.slots
        .filter((slot) => slot.pageNumber === 1)
        .map((slot) => {
          const stamp = stampsById.get(slot.stampId);
          const inkColor = stamp?.inkColor ?? '#9E0B0F';
          const shape = stamp?.shape ?? 'rectangle';
          return (
            <span
              key={slot.id}
              style={{
                left: `${(slot.pdfRect.x / safeW) * 100}%`,
                bottom: `${(slot.pdfRect.y / safeH) * 100}%`,
                width: `${(slot.pdfRect.width / safeW) * 100}%`,
                height: `${(slot.pdfRect.height / safeH) * 100}%`,
                borderColor: shape === 'none' ? 'transparent' : inkColor,
                backgroundColor: `${inkColor}22`,
              }}
              className={cn(
                'absolute block',
                shape !== 'none' && 'border',
                shape === 'circle' && 'rounded-full',
                shape === 'oval' && 'rounded-[999px]',
                (shape === 'rectangle' || shape === 'none') && 'rounded-[1px]',
              )}
            />
          );
        })}
    </div>
  );
}

export function FileDropzone({
  onFileAccepted,
  templates = [],
  stamps = [],
  selectedTemplate = null,
  canManageTemplates = false,
  onSelectTemplate,
  embedded = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOpeningTemplate, setIsOpeningTemplate] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const maxMb = getMaxUploadMb();
  const selectedTemplateId = selectedTemplate?.id ?? null;

  const stampsById = useMemo(
    () => new Map(stamps.map((stamp) => [stamp.id, stamp])),
    [stamps],
  );

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (tpl) =>
        tpl.name.toLowerCase().includes(q) ||
        tpl.code.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        DOCUMENT_TEMPLATE_CATEGORY_LABELS[tpl.category].toLowerCase().includes(q),
    );
  }, [templates, templateSearch]);

  const handleFile = async (file: File) => {
    setError(null);
    setIsProcessing(true);
    try {
      const validation = await validatePdfFile(file);
      if (!validation.valid) {
        setError(validation.error ?? 'Berkas PDF tidak valid.');
        return;
      }
      const buffer = await file.arrayBuffer();
      onFileAccepted({
        name: file.name,
        bytes: new Uint8Array(buffer),
        size: file.size,
      });
    } catch {
      setError('Gagal membaca berkas PDF. Silakan ulangi pemilihan berkas.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePickTemplate = (template: DocumentTemplate) => {
    onSelectTemplate?.(template);
    setTemplateDialogOpen(false);
    setTemplateSearch('');
  };

  const handleOpenTemplateCanvas = async () => {
    if (!selectedTemplate) return;
    setError(null);
    setIsOpeningTemplate(true);
    try {
      if (selectedTemplate.basePdfBase64) {
        const bytes = base64ToUint8Array(selectedTemplate.basePdfBase64);
        onFileAccepted({
          name: selectedTemplate.basePdfFileName || `${selectedTemplate.code.toLowerCase()}.pdf`,
          bytes,
          size: bytes.byteLength,
        });
        return;
      }

      const bytes = await createTemplatePdfBytes(selectedTemplate);
      const slug = selectedTemplate.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      onFileAccepted({
        name: `${slug || 'dokumen-template'}.pdf`,
        bytes,
        size: bytes.byteLength,
      });
    } catch {
      setError('Gagal menyiapkan lembar PDF dari template dokumen.');
    } finally {
      setIsOpeningTemplate(false);
    }
  };

  const activeTemplateSlotNames = useMemo(() => {
    if (!selectedTemplate) return [];
    return selectedTemplate.slots
      .map((slot) => stampsById.get(slot.stampId)?.name)
      .filter((n): n is string => Boolean(n));
  }, [selectedTemplate, stampsById]);

  const dropzoneContent = (
    <>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
        className={cn(
          'rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors duration-150',
          isDragging
            ? 'border-primary bg-primary-container/25'
            : 'border-outline-variant bg-elevation-1',
        )}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-surface text-primary">
          <FileArrowUp size={28} weight="regular" aria-hidden="true" />
        </div>

        <h2 className="text-base font-semibold text-on-surface">
          Unggah Dokumen PDF untuk Dibubuhi Cap
        </h2>
        <p className="mt-1.5 text-sm text-on-surface-variant max-w-md mx-auto leading-relaxed">
          Sistem memverifikasi tipe berkas, header magic bytes <code className="font-mono text-xs">%PDF-</code>, dan batas ukuran maksimal {maxMb} MB.
        </p>

        {/* Kartu ringkasan template aktif langsung di dalam area dropzone */}
        {selectedTemplate && (
          <div className="mx-auto mt-5 max-w-lg rounded-xl border border-primary/35 bg-surface p-3.5 text-left shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <MiniA4Thumb template={selectedTemplate} stampsById={stampsById} />
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                    <Check size={12} weight="bold" aria-hidden="true" />
                    Template Aktif
                  </span>
                  <Badge tone="neutral">
                    {DOCUMENT_TEMPLATE_CATEGORY_LABELS[selectedTemplate.category]}
                  </Badge>
                </div>
                <p className="truncate text-sm font-semibold text-on-surface">
                  {selectedTemplate.name}
                </p>
                <p className="truncate text-xs text-on-surface-variant">
                  {selectedTemplate.slots.length} posisi cap otomatis diterapkan setelah PDF dipilih
                  {activeTemplateSlotNames.length > 0
                    ? ` (${activeTemplateSlotNames.join(', ')})`
                    : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTemplate?.(null)}
              aria-label="Lepas template aktif"
              title="Lepas template"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-elevation-1 text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface transition-colors"
            >
              <X size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
            event.target.value = '';
          }}
        />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {selectedTemplate ? (
            <Button
              variant="primary"
              loading={isOpeningTemplate}
              onClick={() => void handleOpenTemplateCanvas()}
              rightIcon={<ArrowRight size={16} weight="bold" />}
            >
              Buka Kanvas Template
            </Button>
          ) : (
            <Button
              variant="primary"
              loading={isProcessing}
              onClick={() => inputRef.current?.click()}
              leftIcon={<FilePdf size={18} weight="bold" />}
            >
              Pilih Berkas PDF
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => setTemplateDialogOpen(true)}
            leftIcon={<Layout size={18} weight="regular" />}
          >
            {selectedTemplateId ? 'Ganti Template Dokumen' : 'Pilih Template Dokumen'}
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-danger bg-danger-container px-4 py-2.5 text-xs font-medium text-on-danger-container text-left"
          >
            {error}
          </p>
        )}
      </div>

      <Dialog
        open={templateDialogOpen}
        onOpenChange={(nextOpen) => {
          setTemplateDialogOpen(nextOpen);
          if (!nextOpen) setTemplateSearch('');
        }}
      >
        <DialogContent from="top" showCloseButton className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Pilih Template Dokumen</DialogTitle>
            <DialogDescription>
              Pilih tata letak posisi cap yang akan diterapkan otomatis begitu berkas PDF diunggah.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {templates.length > 0 && (
              <div className="relative flex items-center">
                <MagnifyingGlass
                  size={15}
                  weight="regular"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 text-on-surface-variant"
                />
                <input
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={templateSearch}
                  onChange={(event) => setTemplateSearch(event.target.value)}
                  placeholder="Cari surat jalan, faktur pajak, atau kode..."
                  aria-label="Cari template dokumen"
                  className="min-h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                />
              </div>
            )}

            <div className="max-h-[50vh] overflow-y-auto space-y-2.5 pr-0.5">
              {templates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-elevation-1/60 p-5 text-center space-y-2.5">
                  <p className="text-sm font-medium text-on-surface">
                    Belum ada template dokumen tersimpan
                  </p>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {canManageTemplates
                      ? 'Unggah dokumen rutin terlebih dahulu di halaman Template Dokumen agar dapat langsung dipilih di sini.'
                      : 'Belum ada template dokumen yang disiapkan oleh Owner.'}
                  </p>
                  {canManageTemplates && (
                    <div>
                      <Link
                        to="/templates"
                        onClick={() => setTemplateDialogOpen(false)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2 transition-colors"
                      >
                        <Layout size={14} weight="regular" aria-hidden="true" />
                        <span>Buka Template Dokumen</span>
                      </Link>
                    </div>
                  )}
                </div>
              ) : filteredTemplates.length === 0 ? (
                <p className="rounded-xl border border-border bg-elevation-1/50 px-4 py-6 text-center text-xs text-on-surface-variant">
                  Tidak ada template yang cocok dengan kata kunci &ldquo;{templateSearch}&rdquo;.
                </p>
              ) : (
                filteredTemplates.map((tpl) => {
                  const isSelected = tpl.id === selectedTemplateId;
                  const slotNames = tpl.slots
                    .map((slot) => stampsById.get(slot.stampId)?.name)
                    .filter(Boolean);

                  return (
                    <article
                      key={tpl.id}
                      className={cn(
                        'rounded-xl border p-3 transition-colors space-y-3',
                        isSelected
                          ? 'border-primary bg-primary-container/20 ring-1 ring-primary/30'
                          : 'border-border bg-surface hover:border-outline-variant',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <MiniA4Thumb template={tpl} stampsById={stampsById} />

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-medium text-on-surface-variant">
                              {tpl.code}
                            </span>
                            <Badge tone="neutral">
                              {DOCUMENT_TEMPLATE_CATEGORY_LABELS[tpl.category]}
                            </Badge>
                          </div>

                          <p className="truncate text-sm font-semibold text-on-surface">
                            {tpl.name}
                          </p>

                          {tpl.description && (
                            <p className="line-clamp-2 text-xs text-on-surface-variant">
                              {tpl.description}
                            </p>
                          )}

                          <p className="truncate text-[11px] font-mono text-on-surface-variant tabular-nums">
                            {tpl.slots.length} posisi cap
                            {slotNames.length > 0 ? ` · ${slotNames.join(', ')}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-2.5">
                        {isSelected ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setTemplateDialogOpen(false)}
                            leftIcon={<Check size={14} weight="bold" />}
                          >
                            Sedang Digunakan
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handlePickTemplate(tpl)}
                            rightIcon={<ArrowRight size={14} weight="bold" />}
                          >
                            Gunakan Template
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <div>
              {selectedTemplateId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onSelectTemplate?.(null);
                    setTemplateDialogOpen(false);
                  }}
                >
                  Lepas Template
                </Button>
              )}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setTemplateDialogOpen(false)}
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  if (embedded) {
    return dropzoneContent;
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      {dropzoneContent}
    </Card>
  );
}
