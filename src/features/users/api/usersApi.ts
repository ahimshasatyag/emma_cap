import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import {
  appendLocalAuditLog,
  getActiveLocalActor,
  readLocalDb,
  writeLocalDb,
} from '@/lib/localStore';
import type { CreateUserPayload, ManagedUser } from '../types/user.types';

export async function fetchUsers(): Promise<ManagedUser[]> {
  if (hasRemoteApi()) {
    return apiRequest<ManagedUser[]>('/users');
  }
  return readLocalDb().users;
}

export async function createUser(payload: CreateUserPayload): Promise<ManagedUser> {
  if (hasRemoteApi()) {
    return apiRequest<ManagedUser>('/users', {
      method: 'POST',
      body: payload,
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Alamat email tersebut sudah digunakan oleh akun lain.');
  }

  const user: ManagedUser = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: payload.name.trim(),
    email: normalizedEmail,
    role: payload.role,
    active: true,
    allowedStampIds:
      payload.role === 'OWNER'
        ? db.stamps.map((s) => s.id)
        : payload.allowedStampIds,
    createdAt: new Date().toISOString(),
  };

  db.users = [...db.users, user];
  appendLocalAuditLog(db, {
    actor,
    action: 'USER_CREATED',
    targetType: 'USER',
    targetId: user.email,
    summary: `Menambahkan akun ${user.name} (${user.role})`,
    metadata: `izin_cap=${user.allowedStampIds.length}`,
  });
  writeLocalDb(db);

  return user;
}

export async function updateUserStampPermissions(
  userId: string,
  allowedStampIds: string[],
): Promise<ManagedUser> {
  if (hasRemoteApi()) {
    return apiRequest<ManagedUser>(`/users/${userId}/permissions`, {
      method: 'PUT',
      body: { allowedStampIds },
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.users.find((u) => u.id === userId);
  if (!existing) {
    throw new Error('Akun staf tidak ditemukan.');
  }

  const updated: ManagedUser = {
    ...existing,
    allowedStampIds,
  };

  db.users = db.users.map((u) => (u.id === userId ? updated : u));
  appendLocalAuditLog(db, {
    actor,
    action: 'USER_PERMISSION_UPDATED',
    targetType: 'USER',
    targetId: updated.email,
    summary: `Memperbarui matriks izin cap untuk ${updated.name}`,
    metadata: `total_cap=${allowedStampIds.length}`,
  });
  writeLocalDb(db);

  return updated;
}

export async function toggleUserStatus(
  userId: string,
  nextActive: boolean,
  reason?: string,
): Promise<ManagedUser> {
  if (hasRemoteApi()) {
    return apiRequest<ManagedUser>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: { active: nextActive, reason },
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.users.find((u) => u.id === userId);
  if (!existing) {
    throw new Error('Akun staf tidak ditemukan.');
  }
  if (existing.id === actor.id && !nextActive) {
    throw new Error('Anda tidak dapat menonaktifkan akun yang sedang digunakan.');
  }

  const updated: ManagedUser = {
    ...existing,
    active: nextActive,
  };

  db.users = db.users.map((u) => (u.id === userId ? updated : u));
  appendLocalAuditLog(db, {
    actor,
    action: 'USER_STATUS_CHANGED',
    targetType: 'USER',
    targetId: updated.email,
    summary: `${nextActive ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${updated.name}`,
    metadata: reason ? `alasan=${reason}` : undefined,
  });
  writeLocalDb(db);

  return updated;
}
