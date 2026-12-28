import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Check, MagnifyingGlass, SealCheck, X } from '@phosphor-icons/react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import {
  STAMP_SHAPE_LABELS,
  type StampTemplate,
} from '@/features/stamps/types/stamp.types';
import type { UserRole } from '@/types/common.types';
import type { CreateUserPayload } from '../types/user.types';

export interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  stamps: StampTemplate[];
  loading: boolean;
  onSubmit: (payload: CreateUserPayload) => Promise<void>;
}

export function UserFormModal({
  open,
  onClose,
  stamps,
  loading,
  onSubmit,
}: UserFormModalProps) {
  const stampDropdownId = useId();
  const fieldContainerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [allowedStampIds, setAllowedStampIds] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxListHeight: number;
    openUpward: boolean;
  } | null>(null);
  const [stampQuery, setStampQuery] = useState('');
  const [error, setError] = useState('');

  const updatePopoverPosition = useCallback(() => {
    const triggerRect = triggerRef.current?.getBoundingClientRect();
    if (!triggerRect) return;
    const containerRect = fieldContainerRef.current?.getBoundingClientRect() ?? triggerRect;
    const spaceAbove = containerRect.top - 16;
    const maxListHeight = Math.max(120, Math.min(224, spaceAbove - 96));

    setPopoverCoords({
      top: containerRect.top - 6,
      left: triggerRect.left,
      width: triggerRect.width,
      maxListHeight,
      openUpward: true,
    });
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;

    const rafId = window.requestAnimationFrame(() => {
      updatePopoverPosition();
    });

    const handleReposition = () => updatePopoverPosition();
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setDropdownOpen(false);
        triggerRef.current?.focus();
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updatePopoverPosition())
        : null;
    if (resizeObserver && fieldContainerRef.current) {
      resizeObserver.observe(fieldContainerRef.current);
      if (fieldContainerRef.current.parentElement) {
        resizeObserver.observe(fieldContainerRef.current.parentElement);
      }
    }

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [dropdownOpen, allowedStampIds.length, stampQuery, updatePopoverPosition]);

  const handleToggleDropdown = () => {
    setDropdownOpen((prev) => {
      const next = !prev;
      if (next) {
        updatePopoverPosition();
      }
      return next;
    });
  };

  const handleClose = () => {
    setName('');
    setEmail('');
    setRole('OPERATOR');
    setAllowedStampIds([]);
    setDropdownOpen(false);
    setStampQuery('');
    setError('');
    onClose();
  };

  const toggleStamp = (stampId: string) => {
    setAllowedStampIds((prev) =>
      prev.includes(stampId) ? prev.filter((id) => id !== stampId) : [...prev, stampId],
    );
  };

  const activeStampIds = useMemo(
    () => stamps.filter((s) => s.active).map((s) => s.id),
    [stamps],
  );

  const filteredStamps = useMemo(() => {
    const q = stampQuery.trim().toLowerCase();
    return stamps.filter((stamp) => {
      if (!q) return true;
      return (
        stamp.name.toLowerCase().includes(q) ||
        stamp.code.toLowerCase().includes(q) ||
        stamp.organizationLine.toLowerCase().includes(q)
      );
    });
  }, [stamps, stampQuery]);

  const selectedStamps = useMemo(
    () => stamps.filter((s) => allowedStampIds.includes(s.id)),
    [stamps, allowedStampIds],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Nama akun minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Format email tidak valid.');
      return;
    }
    setError('');

    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        role,
        allowedStampIds,
      });
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun baru.');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent from="top" showCloseButton className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah Akun Individu</DialogTitle>
        </DialogHeader>

        <form id="create-user-form" onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-danger bg-danger-container px-3.5 py-2 text-xs font-medium text-on-danger-container"
            >
              {error}
            </p>
          )}

          <Input
            label="Nama Lengkap atau Jabatan"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Staf Administrasi Keuangan"
          />

          <Input
            label="Alamat Email Akun"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@organisasi.local"
          />

          <Select
            label="Peran Akses"
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            options={[
              { value: 'OPERATOR', label: 'Operator (Hanya membubuhkan cap sesuai izin)' },
              { value: 'OWNER', label: 'Owner (Akses penuh tata kelola & pencabutan)' },
            ]}
          />

          {role === 'OPERATOR' && (
            <div ref={fieldContainerRef} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={stampDropdownId} className="text-sm font-medium text-on-surface">
                  Izin Cap Awal
                </label>
                <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                  {allowedStampIds.length} / {stamps.length} dipilih
                </span>
              </div>

              <button
                ref={triggerRef}
                id={stampDropdownId}
                type="button"
                aria-expanded={dropdownOpen}
                aria-haspopup="listbox"
                onClick={handleToggleDropdown}
                className={cn(
                  'min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-left text-sm transition-colors flex items-center justify-between gap-2',
                  dropdownOpen
                    ? 'border-primary ring-2 ring-primary/25'
                    : 'border-border hover:border-outline',
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <SealCheck
                    size={16}
                    weight="regular"
                    className="shrink-0 text-on-surface-variant"
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      'truncate',
                      selectedStamps.length > 0
                        ? 'text-on-surface font-medium'
                        : 'text-on-surface-variant/75',
                    )}
                  >
                    {selectedStamps.length === 0
                      ? 'Pilih master cap yang diizinkan...'
                      : `${selectedStamps.length} master cap dipilih`}
                  </span>
                </span>
                <CaretDown
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                  className={cn(
                    'shrink-0 text-on-surface-variant transition-transform duration-150',
                    dropdownOpen && 'rotate-180',
                  )}
                />
              </button>

              {selectedStamps.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {selectedStamps.map((stamp) => (
                    <span
                      key={stamp.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevation-1 pl-2.5 pr-1.5 py-0.5 text-xs text-on-surface"
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: stamp.inkColor }}
                        aria-hidden="true"
                      />
                      <span className="max-w-[160px] truncate">{stamp.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleStamp(stamp.id)}
                        aria-label={`Hapus izin ${stamp.name}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-on-surface-variant hover:bg-elevation-3 hover:text-on-surface"
                      >
                        <X size={11} weight="bold" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {dropdownOpen &&
                popoverCoords &&
                createPortal(
                  <div
                    ref={popoverRef}
                    style={{
                      position: 'fixed',
                      top: `${popoverCoords.top}px`,
                      left: `${popoverCoords.left}px`,
                      width: `${popoverCoords.width}px`,
                      transform: popoverCoords.openUpward ? 'translateY(-100%)' : undefined,
                    }}
                    className="z-[60] rounded-xl border border-border bg-surface shadow-xl overflow-hidden"
                  >
                    <div className="border-b border-border bg-elevation-1 p-2.5 space-y-2">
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
                          value={stampQuery}
                          onChange={(event) => setStampQuery(event.target.value)}
                          placeholder="Cari unit, nama cap, atau kode..."
                          aria-label="Cari izin cap awal"
                          className="min-h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setAllowedStampIds(activeStampIds)}
                          className="font-medium text-primary hover:text-secondary underline underline-offset-2"
                        >
                          Pilih semua aktif ({activeStampIds.length})
                        </button>
                        {allowedStampIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setAllowedStampIds([])}
                            className="font-medium text-on-surface-variant hover:text-on-surface"
                          >
                            Kosongkan
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      role="listbox"
                      aria-multiselectable="true"
                      aria-label="Daftar pilihan izin cap"
                      style={{ maxHeight: `${popoverCoords.maxListHeight}px` }}
                      className="overflow-y-auto divide-y divide-border/50"
                    >
                      {filteredStamps.length === 0 ? (
                        <p className="px-4 py-5 text-center text-xs text-on-surface-variant">
                          Tidak ada master cap yang cocok dengan pencarian.
                        </p>
                      ) : (
                        filteredStamps.map((stamp) => {
                          const selected = allowedStampIds.includes(stamp.id);
                          return (
                            <button
                              key={stamp.id}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => toggleStamp(stamp.id)}
                              className={cn(
                                'w-full px-3 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors',
                                selected
                                  ? 'bg-primary-container/35 text-on-surface'
                                  : 'hover:bg-elevation-1 text-on-surface',
                              )}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15"
                                  style={{ backgroundColor: stamp.inkColor }}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-on-surface">
                                    {stamp.name}
                                    {!stamp.active && (
                                      <span className="ml-1.5 text-[10px] font-normal text-on-surface-variant">
                                        (Nonaktif)
                                      </span>
                                    )}
                                  </p>
                                  <p className="truncate text-[11px] font-mono text-on-surface-variant">
                                    {stamp.code} | {STAMP_SHAPE_LABELS[stamp.shape]}
                                  </p>
                                </div>
                              </div>

                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                                  selected
                                    ? 'border-primary bg-primary text-on-primary'
                                    : 'border-border bg-surface',
                                )}
                              >
                                {selected && <Check size={12} weight="bold" />}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>,
                  document.body,
                )}
            </div>
          )}
        </form>

        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={loading}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            form="create-user-form"
            loading={loading}
          >
            Simpan Akun
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
