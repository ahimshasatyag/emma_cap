import { useRef, useState } from 'react';
import { FileArrowUp, FilePdf, FileText } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getMaxUploadMb, validatePdfFile } from '@/lib/fileValidation';
import { createSampleOfficialPdfBytes } from '@/lib/pdfStamper';
import { cn } from '@/lib/cn';

export interface FileDropzoneProps {
  onFileAccepted: (file: { name: string; bytes: Uint8Array; size: number }) => void;
  embedded?: boolean;
}

export function FileDropzone({ onFileAccepted, embedded = false }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxMb = getMaxUploadMb();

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

  const handleGenerateSample = async () => {
    setError(null);
    setIsGeneratingSample(true);
    try {
      const bytes = await createSampleOfficialPdfBytes();
      onFileAccepted({
        name: 'contoh-dokumen-resmi-a4.pdf',
        bytes,
        size: bytes.byteLength,
      });
    } catch {
      setError('Gagal membuat berkas PDF contoh.');
    } finally {
      setIsGeneratingSample(false);
    }
  };

  const dropzoneContent = (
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
        <Button
          variant="primary"
          loading={isProcessing}
          onClick={() => inputRef.current?.click()}
          leftIcon={<FilePdf size={18} weight="bold" />}
        >
          Pilih Berkas PDF
        </Button>
        <Button
          variant="secondary"
          loading={isGeneratingSample}
          onClick={() => void handleGenerateSample()}
          leftIcon={<FileText size={18} weight="regular" />}
        >
          Buat PDF Contoh (2 Halaman)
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
