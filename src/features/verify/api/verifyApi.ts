import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import { readLocalDb } from '@/lib/localStore';
import type { VerificationRecord } from '../types/verify.types';

export async function fetchVerificationByToken(token: string): Promise<VerificationRecord> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    return { found: false, verifyToken: '' };
  }

  if (hasRemoteApi()) {
    try {
      return await apiRequest<VerificationRecord>(`/verify/${encodeURIComponent(cleanToken)}`, {
        skipAuth: true,
      });
    } catch {
      return { found: false, verifyToken: cleanToken };
    }
  }

  const db = readLocalDb();
  const doc = db.documents.find(
    (d) =>
      d.verifyToken.toLowerCase() === cleanToken.toLowerCase() ||
      d.documentNumber.toLowerCase() === cleanToken.toLowerCase(),
  );

  if (!doc) {
    return { found: false, verifyToken: cleanToken };
  }

  return {
    found: true,
    verifyToken: doc.verifyToken,
    documentNumber: doc.documentNumber,
    title: doc.title,
    fileName: doc.fileName,
    pageCount: doc.pageCount,
    sha256: doc.sha256,
    status: doc.status,
    stampNames: doc.stampNames,
    issuedBy: doc.createdByName,
    issuedAt: doc.createdAt,
    revokedAt: doc.revokedAt,
    revokedBy: doc.revokedByName,
    revokeReason: doc.revokeReason,
  };
}
