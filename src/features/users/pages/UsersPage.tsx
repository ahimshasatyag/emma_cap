import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle,
  MagnifyingGlass,
  Prohibit,
  SealCheck,
  UserPlus,
  UsersThree,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchStamps } from '@/features/stamps/api/stampsApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import {
  createUser,
  fetchUsers,
  toggleUserStatus,
  updateUserStampPermissions,
} from '../api/usersApi';
import { PermissionMatrix } from '../components/PermissionMatrix';
import { UserFormModal } from '../components/UserFormModal';
import { UsersSkeleton } from '../skeleton/UsersSkeleton';
import type { ManagedUser } from '../types/user.types';

type UsersTab = 'accounts' | 'permissions';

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

export function UsersPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<UsersTab>('accounts');
  const [selectedPermissionUserId, setSelectedPermissionUserId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<ManagedUser | null>(null);
  const debouncedSearch = useDebounce(search, 180);

  const { data: users = [], isLoading: isUsersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const { data: stamps = [], isLoading: isStampsLoading } = useQuery({
    queryKey: ['stamps'],
    queryFn: fetchStamps,
  });

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      notify({
        tone: 'success',
        title: `Akun ${created.name} berhasil ditambahkan`,
        description: `Email ${created.email} kini dapat masuk dengan peran ${created.role}.`,
      });
    },
  });

  const permMutation = useMutation({
    mutationFn: ({ userId, allowedStampIds }: { userId: string; allowedStampIds: string[] }) =>
      updateUserStampPermissions(userId, allowedStampIds),
    onSuccess: (updated) => {
      queryClient.setQueryData<ManagedUser[]>(['users'], (prev) =>
        (prev ?? []).map((u) => (u.id === updated.id ? updated : u)),
      );
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      void refreshUser();
      notify({
        tone: 'success',
        title: `Izin cap ${updated.name} diperbarui`,
        description: `Total ${updated.allowedStampIds.length} master cap kini diizinkan.`,
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal memperbarui izin cap',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      userId,
      nextActive,
      reason,
    }: {
      userId: string;
      nextActive: boolean;
      reason?: string;
    }) => toggleUserStatus(userId, nextActive, reason),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setStatusTarget(null);
      notify({
        tone: updated.active ? 'success' : 'warning',
        title: updated.active
          ? `Akun ${updated.name} diaktifkan`
          : `Akun ${updated.name} dinonaktifkan`,
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal mengubah status akun',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const filteredUsers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, debouncedSearch]);

  const columns: TableColumn<ManagedUser>[] = [
    {
      key: 'identity',
      header: 'Akun Staf',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container/60 text-xs font-semibold text-on-primary-container"
          >
            {getInitials(row.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-on-surface">{row.name}</p>
            <p className="truncate font-mono text-xs text-on-surface-variant">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Peran',
      render: (row) => (
        <Badge tone={row.role === 'OWNER' ? 'primary' : 'neutral'}>{row.role}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          tone={row.active ? 'success' : 'danger'}
          icon={
            row.active ? (
              <CheckCircle size={13} weight="fill" />
            ) : (
              <Prohibit size={13} weight="fill" />
            )
          }
        >
          {row.active ? 'Aktif' : 'Nonaktif'}
        </Badge>
      ),
    },
    {
      key: 'stampsCount',
      header: 'Izin Cap',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setSelectedPermissionUserId(row.id);
            setActiveTab('permissions');
          }}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-elevation-1 px-2.5 py-1 font-mono text-xs text-on-surface hover:border-outline hover:bg-elevation-2 transition-colors tabular-nums"
        >
          <SealCheck size={13} weight="regular" aria-hidden="true" />
          <span>
            {row.role === 'OWNER' ? 'Semua cap aktif' : `${row.allowedStampIds.length} cap`}
          </span>
        </button>
      ),
    },
    {
      key: 'action',
      header: 'Tindakan',
      align: 'right',
      render: (row) => {
        const isSelf = currentUser?.id === row.id;
        if (isSelf) {
          return <span className="text-xs text-on-surface-variant">Sesi aktif</span>;
        }
        return row.active ? (
          <Button variant="danger" size="sm" onClick={() => setStatusTarget(row)}>
            Nonaktifkan
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setStatusTarget(row)}>
            Aktifkan
          </Button>
        );
      },
    },
  ];

  const isLoading = isUsersLoading || isStampsLoading;

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
              Manajemen Akun &amp; Izin Cap
            </h1>
            <p className="text-sm text-on-surface-variant">
              Kelola akun individu staf untuk hak akses cap per Operator.
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => setCreateOpen(true)}
            leftIcon={<UserPlus size={18} weight="bold" />}
            className="shrink-0"
          >
            Tambah Akun Staf
          </Button>
        </div>

        <div className="px-5 py-3 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Tampilan manajemen pengguna"
            className="inline-flex items-center rounded-xl border border-border bg-elevation-1 p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'accounts'}
              onClick={() => setActiveTab('accounts')}
              className={cn(
                'inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors',
                activeTab === 'accounts'
                  ? 'bg-surface text-on-surface shadow-xs ring-1 ring-border'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              <UsersThree size={15} weight="regular" aria-hidden="true" />
              <span>Daftar Akun ({users.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'permissions'}
              onClick={() => setActiveTab('permissions')}
              className={cn(
                'inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors',
                activeTab === 'permissions'
                  ? 'bg-surface text-on-surface shadow-xs ring-1 ring-border'
                  : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              <SealCheck size={15} weight="regular" aria-hidden="true" />
              <span>Atur Izin Cap ({stamps.length})</span>
            </button>
          </div>

          <div className="w-full md:w-72">
            <Input
              aria-label="Cari akun staf"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, email, atau peran..."
              leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
            />
          </div>
        </div>

        {isLoading ? (
          <UsersSkeleton mode={activeTab} rows={5} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            embedded
            icon={<UsersThree size={24} weight="regular" />}
            title="Tidak ada akun yang cocok dengan pencarian"
            description="Ubah kata kunci pencarian atau kosongkan kolom cari untuk melihat seluruh staf terdaftar."
            action={
              <Button variant="secondary" onClick={() => setSearch('')}>
                Reset Pencarian
              </Button>
            }
          />
        ) : activeTab === 'accounts' ? (
          <Table
            embedded
            pageSize={10}
            columns={columns}
            rows={filteredUsers}
            getRowKey={(row) => row.id}
            caption="Daftar akun terdaftar"
          />
        ) : stamps.length > 0 ? (
          <PermissionMatrix
            embedded
            users={filteredUsers}
            stamps={stamps}
            selectedUserId={selectedPermissionUserId}
            onSelectUser={setSelectedPermissionUserId}
            isUpdating={permMutation.isPending}
            onTogglePermission={(targetUser, stampId, granted) => {
              const nextIds = granted
                ? Array.from(new Set([...targetUser.allowedStampIds, stampId]))
                : targetUser.allowedStampIds.filter((id) => id !== stampId);
              permMutation.mutate({ userId: targetUser.id, allowedStampIds: nextIds });
            }}
            onBulkUpdatePermissions={(targetUser, allowedStampIds) => {
              permMutation.mutate({ userId: targetUser.id, allowedStampIds });
            }}
          />
        ) : (
          <EmptyState
            embedded
            icon={<SealCheck size={24} weight="regular" />}
            title="Belum ada master cap tersedia"
            description="Buat minimal satu master cap di menu Master Cap agar izin akses Operator dapat diatur di sini."
          />
        )}
      </Card>

      <UserFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        stamps={stamps}
        loading={createMutation.isPending}
        onSubmit={async (payload) => {
          await createMutation.mutateAsync(payload);
        }}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        tone={statusTarget?.active ? 'danger' : 'primary'}
        title={
          statusTarget?.active
            ? `Nonaktifkan akun ${statusTarget.name}?`
            : `Aktifkan akun ${statusTarget?.name ?? ''}?`
        }
        description={
          statusTarget?.active
            ? 'Akun ini tidak lagi dapat masuk ke sistem atau membubuhkan cap baru.'
            : 'Akun ini akan dapat masuk kembali sesuai izin cap yang ditetapkan.'
        }
        confirmLabel={statusTarget?.active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
        requireReason={Boolean(statusTarget?.active)}
        reasonLabel="Alasan Penonaktifan Akun"
        reasonPlaceholder="Contoh: Staf sudah tidak bertugas di divisi terkait"
        loading={statusMutation.isPending}
        onConfirm={async (reason) => {
          if (!statusTarget) return;
          await statusMutation.mutateAsync({
            userId: statusTarget.id,
            nextActive: !statusTarget.active,
            reason,
          });
        }}
      />
    </>
  );
}
