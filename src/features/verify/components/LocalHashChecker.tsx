import { useRef, useState } from 'react';
import { CheckCircle, FilePdf, Fingerprint, XCircle } from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { computeSha256Hex } from '@/lib/sha256';
import { formatFileSize, validatePdfFile } from '@/lib/fileValidation';

export interface LocalHashCheckerProps {
  expectedHash?: string;
  embedded?: boolean;
}

interface HashCheckOutcome {
  fileName: string;
  fileSize: number;
  computedHash: string;
  matches: boolean | null;
}

export function LocalHashChecker({ expectedHash, embedded = false }: LocalHashCheckerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isComputing, setIsComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<HashCheckOutcome | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setOutcome(null);

    const validation = await validatePdfFile(file);
    if (!validation.valid) {
      setError(validation.error ?? 'Berkas PDF tidak valid.');
      return;
    }

    setIsComputing(true);
    try {
      const computedHash = await computeSha256Hex(file);
      const matches = expectedHash
        ? computedHash.toLowerCase() === expectedHash.toLowerCase()
        : null;
      setOutcome({
        fileName: file.name,
        fileSize: file.size,
        computedHash,
        matches,
      });
    } catch {
      setError('Gagal menghitung SHA-256 pada browser ini.');
    } finally {
      setIsComputing(false);
    }
  };

  const checkerBody = (
    <div>

      <div className="p-6 space-y-4">
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files?.[0];
            if (file) void processFile(file);
          }}
          className="rounded-xl border-2 border-dashed border-outline-variant bg-elevation-1 p-6 text-center space-y-3"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-surface border border-border text-on-surface-variant">
            <Fingerprint size={22} weight="regular" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-on-surface">
              Pilih atau jatuhkan salinan PDF untuk memeriksa keutuhan berkas
            </p>
            <p className="text-xs text-on-surface-variant">
              Jika satu piksel atau karakter PDF diubah setelah finalisasi, nilai SHA-256 akan berbeda.
            </p>
          </div>
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void processFile(file);
                event.target.value = '';
              }}
            />
            <Button
              variant="secondary"
              loading={isComputing}
              onClick={() => inputRef.current?.click()}
              leftIcon={<FilePdf size={16} weight="regular" />}
            >
              Pilih Berkas PDF Lokal
            </Button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-danger bg-danger-container px-4 py-3 text-xs font-medium text-on-danger-container"
          >
            {error}
          </div>
        )}

        {outcome && (
          <div className="space-y-3">
            {outcome.matches === true && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-success/50 bg-success-container px-4 py-3.5 text-on-success-container"
              >
                <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">Hash SHA-256 Cocok Sempurna</p>
                  <p className="text-xs">
                    Berkas <span className="font-medium">{outcome.fileName}</span> ({formatFileSize(outcome.fileSize)}) identik dengan dokumen asli yang difinalisasi.
                  </p>
                </div>
              </div>
            )}

            {outcome.matches === false && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-danger bg-danger-container px-4 py-3.5 text-on-danger-container"
              >
                <XCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">Hash SHA-256 Tidak Cocok</p>
                  <p className="text-xs">
                    Berkas <span className="font-medium">{outcome.fileName}</span> berbeda dari versi yang tercatat pada token ini atau telah mengalami modifikasi.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-border bg-elevation-1 p-3.5 space-y-1">
              <p className="text-xs font-medium text-on-surface-variant">
                Hash SHA-256 hasil perhitungan lokal ({outcome.fileName}):
              </p>
              <p className="font-mono text-xs text-on-surface break-all select-all">
                {outcome.computedHash}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return checkerBody;
  }

  return <Card padding="none">{checkerBody}</Card>;
}
