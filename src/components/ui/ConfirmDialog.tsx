import { useState } from 'react';
import { Warning } from '@phosphor-icons/react';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  tone = 'primary',
  requireReason = false,
  reasonLabel = 'Alasan tindakan',
  reasonPlaceholder = 'Tuliskan alasan resmi (minimal 8 karakter)',
  loading = false,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const handleClose = () => {
    setReason('');
    setReasonError('');
    onClose();
  };

  const handleConfirm = async () => {
    if (requireReason) {
      const trimmed = reason.trim();
      if (trimmed.length < 8) {
        setReasonError('Alasan wajib diisi minimal 8 karakter untuk catatan audit.');
        return;
      }
      setReasonError('');
      await onConfirm(trimmed);
      setReason('');
      return;
    }

    await onConfirm();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={handleConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          {tone === 'danger' && (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger-container text-on-danger-container">
              <Warning size={18} weight="fill" aria-hidden="true" />
            </span>
          )}
          <p className="text-sm leading-relaxed text-on-surface">{description}</p>
        </div>

        {requireReason && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-reason-input" className="text-sm font-medium text-on-surface">
              {reasonLabel}
              <span className="ml-0.5 text-notification" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id="confirm-reason-input"
              rows={3}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (reasonError) setReasonError('');
              }}
              placeholder={reasonPlaceholder}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
            {reasonError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {reasonError}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
