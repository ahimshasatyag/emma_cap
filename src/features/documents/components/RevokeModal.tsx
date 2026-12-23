import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { StampedDocumentRecord } from '../types/document.types';

export interface RevokeModalProps {
  document: StampedDocumentRecord | null;
  loading: boolean;
  onClose: () => void;
  onConfirmRevoke: (documentId: string, reason: string) => Promise<void>;
}

export function RevokeModal({
  document,
  loading,
  onClose,
  onConfirmRevoke,
}: RevokeModalProps) {
  return (
    <ConfirmDialog
      open={Boolean(document)}
      onClose={onClose}
      tone="danger"
      title={`Cabut Dokumen ${document?.documentNumber ?? ''}`}
      description={`Dokumen "${document?.title ?? ''}" akan langsung berstatus DICABUT pada halaman verifikasi QR publik. Riwayat pencabutan tersimpan permanen di audit log.`}
      confirmLabel="Cabut Dokumen"
      cancelLabel="Batal"
      requireReason
      reasonLabel="Alasan Pencabutan Resmi"
      reasonPlaceholder="Contoh: Revisi nominal lampiran, digantikan oleh dokumen versi terbaru"
      loading={loading}
      onConfirm={async (reason) => {
        if (!document || !reason) return;
        await onConfirmRevoke(document.id, reason);
      }}
    />
  );
}
