import { useMemo, useState } from 'react';
import {
  CheckCircle,
  LockSimple,
  MagnifyingGlass,
  Prohibit,
  SealCheck,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import {
  STAMP_SHAPE_LABELS,
  type StampTemplate,
} from '@/features/stamps/types/stamp.types';
import type { ManagedUser } from '../types/user.types';

type AccessFilter = 'ALL' | 'GRANTED' | 'REVOKED';

function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export interface PermissionMatrixProps {
  users: ManagedUser[];
  stamps: StampTemplate[];
  selectedUserId?: string | null;
  onSelectUser?: (userId: string) => void;
  embedded?: boolean;
  isUpdating?: boolean;
  onTogglePermission: (user: ManagedUser, stampId: string, granted: boolean) => void;
  onBulkUpdatePermissions?: (user: ManagedUser, allowedStampIds: string[]) => void;
}

export function PermissionMatrix({
  users,
  stamps,
  selectedUserId,
  onSelectUser,
  embedded = false,
  isUpdating = false,
  onTogglePermission,
  onBulkUpdatePermissions,
}: PermissionMatrixProps) {
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [stampQuery, setStampQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('ALL');
  const debouncedStampQuery = useDebounce(stampQuery, 150);

  const defaultUser = useMemo(
    () => users.find((u) => u.role === 'OPERATOR') ?? users[0] ?? null,
    [users],
  );

  const activeUserId = selectedUserId ?? internalSelectedId ?? defaultUser?.id ?? null;
  const selectedUser =
    users.find((u) => u.id === activeUserId) ?? defaultUser;

  const handleSelectUser = (userId: string) => {
    setInternalSelectedId(userId);
    onSelectUser?.(userId);
  };

  const isOwner = selectedUser?.role === 'OWNER';
  const isEditable = Boolean(selectedUser && !isOwner && selectedUser.active);
  const activeStampIds = useMemo(
    () => stamps.filter((s) => s.active).map((s) => s.id),
    [stamps],
  );

  const allActiveGranted = useMemo(() => {
    if (!selectedUser || activeStampIds.length === 0) return false;
    return activeStampIds.every((id) => selectedUser.allowedStampIds.includes(id));
  }, [selectedUser, activeStampIds]);

  const handleGrantAllActive = () => {
    if (!selectedUser || !onBulkUpdatePermissions || activeStampIds.length === 0) return;
    const mergedIds = Array.from(new Set([...selectedUser.allowedStampIds, ...activeStampIds]));
    onBulkUpdatePermissions(selectedUser, mergedIds);
    if (accessFilter === 'REVOKED') {
      setAccessFilter('ALL');
    }
  };

  const handleRevokeAll = () => {
    if (!selectedUser || !onBulkUpdatePermissions) return;
    onBulkUpdatePermissions(selectedUser, []);
    if (accessFilter === 'GRANTED') {
      setAccessFilter('ALL');
    }
  };

  const grantedCountForSelected = useMemo(() => {
    if (!selectedUser) return 0;
    if (selectedUser.role === 'OWNER') return activeStampIds.length;
    return selectedUser.allowedStampIds.filter((id) =>
      stamps.some((s) => s.id === id),
    ).length;
  }, [selectedUser, activeStampIds.length, stamps]);

  const filteredStamps = useMemo(() => {
    if (!selectedUser) return [];
    const q = debouncedStampQuery.trim().toLowerCase();

    return stamps.filter((stamp) => {
      const granted = isOwner || selectedUser.allowedStampIds.includes(stamp.id);
      if (accessFilter === 'GRANTED' && !granted) return false;
      if (accessFilter === 'REVOKED' && granted) return false;
      if (!q) return true;
      return (
        stamp.name.toLowerCase().includes(q) ||
        stamp.code.toLowerCase().includes(q) ||
        stamp.organizationLine.toLowerCase().includes(q)
      );
    });
  }, [stamps, selectedUser, isOwner, accessFilter, debouncedStampQuery]);

  const workspace = (
    <div className="px-5 pt-2 pb-6 sm:px-6">
      <div className="grid grid-cols-1 lg:grid-cols-[288px_1fr] gap-5 items-start">
        {/* Panel Kiri: Daftar Staf yang Dapat Dipilih */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-on-surface-variant">
              Pilih Akun Staf ({users.length})
            </p>
          </div>

          <div
            role="listbox"
            aria-label="Daftar akun staf untuk pengaturan izin cap"
            className="space-y-1.5 max-h-[480px] overflow-y-auto pr-0.5"
          >
            {users.map((staff) => {
              const isSelected = selectedUser?.id === staff.id;
              const staffIsOwner = staff.role === 'OWNER';
              const staffGrantedCount = staffIsOwner
                ? activeStampIds.length
                : staff.allowedStampIds.filter((id) => stamps.some((s) => s.id === id)).length;

              return (
                <button
                  key={staff.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectUser(staff.id)}
                  className={cn(
                    'w-full rounded-xl border p-3 text-left transition-colors duration-150 flex items-center gap-3',
                    isSelected
                      ? 'border-primary/30 bg-primary-container/50 text-on-primary-container ring-1 ring-primary/20'
                      : 'border-border/80 bg-elevation-1/50 text-on-surface hover:bg-elevation-2/70',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      isSelected
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface text-on-surface border border-border',
                    )}
                  >
                    {getInitials(staff.name)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{staff.name}</p>
                    </div>
                    <p
                      className={cn(
                        'truncate text-[11px] font-mono',
                        isSelected ? 'opacity-85' : 'text-on-surface-variant',
                      )}
                    >
                      {staff.email}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                          isSelected
                            ? 'bg-surface/80 text-on-surface'
                            : 'bg-elevation-2 text-on-surface-variant',
                        )}
                      >
                        {staff.role}
                      </span>
                      <span
                        className={cn(
                          'text-[11px] font-mono tabular-nums',
                          isSelected ? 'opacity-90' : 'text-on-surface-variant',
                        )}
                      >
                        {staffIsOwner
                          ? 'Semua cap aktif'
                          : `${staffGrantedCount}/${stamps.length} cap`}
                      </span>
                      {!staff.active && (
                        <span className="text-[10px] font-medium text-danger">(Nonaktif)</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel Kanan: Daftar Akses Cap dengan Pencarian, Filter, dan Switch */}
        {selectedUser ? (
          <div className="rounded-xl border border-border/80 bg-elevation-1/40 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-on-surface truncate">
                    {selectedUser.name}
                  </h2>
                  <Badge tone={isOwner ? 'primary' : 'neutral'}>{selectedUser.role}</Badge>
                  {!selectedUser.active && (
                    <Badge tone="danger" icon={<Prohibit size={12} weight="fill" />}>
                      Nonaktif
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant">
                  {isOwner
                    ? 'Akun Owner otomatis memiliki akses penuh ke seluruh master cap aktif.'
                    : `${grantedCountForSelected} dari ${stamps.length} master cap diizinkan untuk akun ini.`}
                </p>
              </div>

              {isEditable && onBulkUpdatePermissions && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={isUpdating}
                    disabled={activeStampIds.length === 0 || allActiveGranted}
                    onClick={handleGrantAllActive}
                    leftIcon={<CheckCircle size={14} weight="bold" />}
                  >
                    {allActiveGranted
                      ? 'Semua Aktif Diizinkan'
                      : `Izinkan Semua Aktif (${activeStampIds.length})`}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isUpdating || selectedUser.allowedStampIds.length === 0}
                    onClick={handleRevokeAll}
                  >
                    Cabut Semua
                  </Button>
                </div>
              )}
            </div>

            {isOwner && (
              <div className="flex items-start gap-2.5 rounded-xl border border-outline-variant/60 bg-surface px-3.5 py-2.5 text-xs text-on-surface-variant">
                <LockSimple size={16} weight="bold" className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Hak akses Owner tidak perlu diatur satu per satu. Pilih akun berstatus <strong className="text-on-surface">OPERATOR</strong> di panel kiri untuk mengaktifkan atau mencabut izin cap tertentu.
                </span>
              </div>
            )}

            {!isOwner && !selectedUser.active && (
              <div className="flex items-start gap-2.5 rounded-xl border border-danger/50 bg-danger-container px-3.5 py-2.5 text-xs text-on-danger-container">
                <Prohibit size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  Akun ini sedang dinonaktifkan. Aktifkan kembali akun di tab Daftar Akun sebelum mengubah izin cap.
                </span>
              </div>
            )}

            {/* Bar Pencarian & Filter Cap (skalabel hingga ratusan cap) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="flex-1">
                <Input
                  aria-label="Cari master cap untuk diatur izinnya"
                  value={stampQuery}
                  onChange={(event) => setStampQuery(event.target.value)}
                  placeholder="Cari kode cap, nama cap, atau unit..."
                  leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter status izin cap"
                className="inline-flex items-center rounded-xl border border-border bg-surface p-1 self-start"
              >
                {(
                  [
                    { key: 'ALL', label: `Semua (${stamps.length})` },
                    { key: 'GRANTED', label: `Diizinkan (${grantedCountForSelected})` },
                    {
                      key: 'REVOKED',
                      label: `Belum (${Math.max(0, stamps.length - grantedCountForSelected)})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={accessFilter === item.key}
                    onClick={() => setAccessFilter(item.key)}
                    className={cn(
                      'min-h-8 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap',
                      accessFilter === item.key
                        ? 'bg-primary-container/65 text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Daftar Cap dengan Switch (tanpa tabel horizontal) */}
            {filteredStamps.length === 0 ? (
              <EmptyState
                embedded
                icon={<SealCheck size={22} weight="regular" />}
                title="Tidak ada master cap yang sesuai filter"
                description="Ubah kata kunci pencarian atau pilih filter Semua untuk menampilkan seluruh daftar cap."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setStampQuery('');
                      setAccessFilter('ALL');
                    }}
                  >
                    Reset Filter Cap
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-0.5">
                {filteredStamps.map((stamp) => {
                  const granted = isOwner || selectedUser.allowedStampIds.includes(stamp.id);

                  return (
                    <div
                      key={stamp.id}
                      className={cn(
                        'rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-3',
                        granted
                          ? 'border-primary/30 bg-surface'
                          : 'border-border/80 bg-surface/65',
                      )}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className="mt-1 h-3 w-3 rounded-full shrink-0 border border-black/15"
                          style={{ backgroundColor: stamp.inkColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-on-surface">
                            {stamp.name}
                          </p>
                          <p className="truncate text-[11px] font-mono text-on-surface-variant">
                            {stamp.code} | {STAMP_SHAPE_LABELS[stamp.shape]}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                            <span
                              className={cn(
                                'text-[11px] font-medium',
                                granted ? 'text-success' : 'text-on-surface-variant',
                              )}
                            >
                              {granted ? 'Diizinkan' : 'Tidak diizinkan'}
                            </span>
                            {!stamp.active && (
                              <span className="rounded bg-elevation-2 px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant">
                                Cap Nonaktif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={granted}
                        disabled={!isEditable}
                        aria-label={`Izin cap ${stamp.name} untuk ${selectedUser.name}`}
                        onClick={() => onTogglePermission(selectedUser, stamp.id, !granted)}
                        className={cn(
                          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200',
                          'disabled:opacity-50',
                          granted ? 'bg-primary' : 'bg-border dark:bg-white/20',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200',
                            granted ? 'translate-x-5 bg-on-primary' : 'translate-x-0',
                          )}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );

  if (embedded) {
    return workspace;
  }

  return (
    <Card padding="none">
      <CardHeader
        title="Pengaturan Izin Cap per Staf"
        description="Pilih staf di sisi kiri lalu aktifkan atau nonaktifkan cap yang diizinkan."
      />
      {workspace}
    </Card>
  );
}
