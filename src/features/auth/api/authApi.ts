import { apiRequest, hasRemoteApi, setStoredToken } from '@/lib/apiClient';
import { appendLocalAuditLog, readLocalDb, writeLocalDb } from '@/lib/localStore';
import type { AuthSession, AuthUser, LoginPayload } from '../types/auth.types';

export async function loginRequest(payload: LoginPayload): Promise<AuthSession> {
  if (hasRemoteApi()) {
    const session = await apiRequest<AuthSession>('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    });
    setStoredToken(session.token);
    return session;
  }

  const db = readLocalDb();
  const normalizedEmail = payload.email.trim().toLowerCase();
  const matched = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!matched) {
    throw new Error('Email akun tidak terdaftar. Periksa kembali alamat email Anda.');
  }

  if (!matched.active) {
    throw new Error('Akun ini sedang dinonaktifkan oleh Owner.');
  }

  if (payload.password.trim().length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }

  const token = `local-session-${matched.id}-${Date.now()}`;
  db.sessionUserId = matched.id;
  appendLocalAuditLog(db, {
    actor: matched,
    action: 'LOGIN',
    targetType: 'AUTH',
    targetId: matched.id,
    summary: `${matched.name} masuk ke sistem`,
    metadata: `role=${matched.role}`,
  });
  writeLocalDb(db);
  setStoredToken(token);

  return { token, user: matched };
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  if (hasRemoteApi()) {
    try {
      return await apiRequest<AuthUser>('/auth/me');
    } catch {
      return null;
    }
  }

  const db = readLocalDb();
  if (!db.sessionUserId) return null;
  const user = db.users.find((u) => u.id === db.sessionUserId && u.active) ?? null;
  return user;
}

export async function logoutRequest(): Promise<void> {
  if (hasRemoteApi()) {
    try {
      await apiRequest<void>('/auth/logout', { method: 'POST' });
    } catch {
      // Tetap hapus token lokal meskipun jaringan gagal
    }
    setStoredToken(null);
    return;
  }

  const db = readLocalDb();
  const current = db.users.find((u) => u.id === db.sessionUserId);
  if (current) {
    appendLocalAuditLog(db, {
      actor: current,
      action: 'LOGOUT',
      targetType: 'AUTH',
      targetId: current.id,
      summary: `${current.name} keluar dari sesi`,
    });
  }
  db.sessionUserId = null;
  writeLocalDb(db);
  setStoredToken(null);
}
