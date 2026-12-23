import { useState } from 'react';
import { LockKey } from '@phosphor-icons/react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { StampPlacementItem } from '../types/document.types';

export interface FinalizeModalProps {
  open: boolean;
  onClose: () => void;
  defaultTitle: string;
  fileName: string;
  pageCount: number;
  placements: StampPlacementItem[];
  loading: boolean;
  onConfirm: (title: string) => Promise<void>;
}

export function FinalizeModal({
  open,
  onClose,
  defaultTitle,
  fileName,
  pageCount,
  placements,
  loading,
  onConfirm,
}: FinalizeModalProps) {
  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const [error, setError] = useState('');

  const title = draftTitle ?? defaultTitle;

  const handleClose = () => {
    setDraftTitle(null);
    setError('');
    onClose();
  };

  const handleConfirm = async () => {
    const trimmed = title.trim();
    if (trimmed.length < 3) {
      setError('Judul dokumen minimal 3 karakter.');
      return;
    }
    setError('');
    await onConfirm(trimmed);
    setDraftTitle(null);
  };

  const stampCount = placements.filter((p) => p.kind === 'stamp').length;
  const qrCount = placements.filter((p) => p.kind === 'qr').length;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Finalisasi & Kunci Dokumen ke Audit Log"
      description="Setelah difinalisasi, cap disematkan permanen ke PDF dan sidik jari SHA-256 dicatat."
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Batal
          </Button>
          <Button
            variant="primary"
            loading={loading}
            onClick={() => void handleConfirm()}
            leftIcon={<LockKey size={16} weight="bold" />}
          >
            Finalisasi &amp; Terbitkan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Judul Resmi Dokumen"
          required
          value={title}
          onChange={(event) => {
            setDraftTitle(event.target.value);
            if (error) setError('');
          }}
          placeholder="Contoh: Surat Keputusan Pengadaan 2026"
          error={error}
        />

        <dl className="rounded-xl border border-border bg-elevation-1 p-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-on-surface-variant">Berkas Sumber</dt>
            <dd className="mt-0.5 font-medium text-on-surface truncate">{fileName}</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Jumlah Halaman</dt>
            <dd className="mt-0.5 font-mono text-on-surface tabular-nums">{pageCount} halaman</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Cap Disematkan</dt>
            <dd className="mt-0.5 font-mono text-on-surface tabular-nums">{stampCount} cap</dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Blok QR Verifikasi</dt>
            <dd className="mt-0.5 font-mono text-on-surface tabular-nums">{qrCount} blok</dd>
          </div>
        </dl>

        <p className="text-xs text-on-surface-variant leading-relaxed">
          Tindakan ini menerbitkan token verifikasi publik baru. Jika terjadi kesalahan setelah terbit, dokumen hanya dapat ditandai <span className="font-semibold text-danger">DICABUT</span> oleh Owner dan tidak dapat dihapus dari audit log.
        </p>
      </div>
    </Modal>
  );
}
