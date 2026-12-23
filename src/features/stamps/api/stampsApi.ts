import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import {
  appendLocalAuditLog,
  getActiveLocalActor,
  readLocalDb,
  writeLocalDb,
} from '@/lib/localStore';
import { STAMP_SHAPE_LABELS, type CreateStampPayload, type StampTemplate } from '../types/stamp.types';

export async function fetchStamps(): Promise<StampTemplate[]> {
  if (hasRemoteApi()) {
    return apiRequest<StampTemplate[]>('/stamps');
  }
  return readLocalDb().stamps;
}

export async function createStamp(payload: CreateStampPayload): Promise<StampTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<StampTemplate>('/stamps', {
      method: 'POST',
      body: payload,
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const seq = String(db.stamps.length + 1).padStart(2, '0');
  const now = new Date().toISOString();

  const stamp: StampTemplate = {
    id: `stp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    code: `CAP-ORG-${seq}`,
    name: payload.name.trim(),
    organizationLine: payload.organizationLine.trim().toUpperCase(),
    subtitleLine: payload.subtitleLine.trim().toUpperCase(),
    shape: payload.shape,
    inkColor: payload.inkColor,
    nameFontFamily: payload.nameFontFamily.trim() || 'Inter',
    organizationFontFamily: payload.organizationFontFamily.trim() || 'Inter',
    subtitleFontFamily: payload.subtitleFontFamily.trim() || 'JetBrains Mono',
    active: true,
    allowDynamicText: payload.allowDynamicText,
    createdAt: now,
    updatedAt: now,
  };

  db.stamps = [stamp, ...db.stamps];
  // Berikan otomatis izin cap baru kepada akun Owner
  db.users = db.users.map((u) =>
    u.role === 'OWNER'
      ? { ...u, allowedStampIds: Array.from(new Set([...u.allowedStampIds, stamp.id])) }
      : u,
  );
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_CREATED',
    targetType: 'STAMP',
    targetId: stamp.code,
    summary: `Membuat master cap baru "${stamp.name}" (${STAMP_SHAPE_LABELS[stamp.shape]})`,
    metadata: `tinta=${stamp.inkColor} font=${stamp.nameFontFamily}/${stamp.organizationFontFamily}/${stamp.subtitleFontFamily}`,
  });
  writeLocalDb(db);

  return stamp;
}

export async function toggleStampActive(
  stampId: string,
  nextActive: boolean,
  reason?: string,
): Promise<StampTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<StampTemplate>(`/stamps/${stampId}/status`, {
      method: 'PATCH',
      body: { active: nextActive, reason },
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.stamps.find((s) => s.id === stampId);
  if (!existing) {
    throw new Error('Master cap tidak ditemukan.');
  }

  const updated: StampTemplate = {
    ...existing,
    active: nextActive,
    updatedAt: new Date().toISOString(),
  };

  db.stamps = db.stamps.map((s) => (s.id === stampId ? updated : s));
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_STATUS_CHANGED',
    targetType: 'STAMP',
    targetId: updated.code,
    summary: `${nextActive ? 'Mengaktifkan' : 'Menonaktifkan'} master cap "${updated.name}"`,
    metadata: reason ? `alasan=${reason}` : undefined,
  });
  writeLocalDb(db);

  return updated;
}
