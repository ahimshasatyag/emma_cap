import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import { readLocalDb } from '@/lib/localStore';
import type { StampedDocumentRecord } from '@/features/documents/types/document.types';
import type { VerificationRecord } from '../types/verify.types';

function toVerificationRecord(doc: StampedDocumentRecord): VerificationRecord {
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
  const normalized = cleanToken.toLowerCase();
  const doc = db.documents.find(
    (d) =>
      d.verifyToken.toLowerCase() === normalized ||
      d.documentNumber.toLowerCase() === normalized ||
      d.sha256.toLowerCase() === normalized,
  );

  if (!doc) {
    return { found: false, verifyToken: cleanToken };
  }

  return toVerificationRecord(doc);
}

export async function fetchVerificationByHash(sha256: string): Promise<VerificationRecord> {
  const cleanHash = sha256.trim().toLowerCase();
  if (!cleanHash) {
    return { found: false, verifyToken: '' };
  }

  if (hasRemoteApi()) {
    try {
      return await apiRequest<VerificationRecord>(`/verify/hash/${encodeURIComponent(cleanHash)}`, {
        skipAuth: true,
      });
    } catch {
      return { found: false, verifyToken: '' };
    }
  }

  const db = readLocalDb();
  const doc = db.documents.find((d) => d.sha256.toLowerCase() === cleanHash);
  if (!doc) {
    return { found: false, verifyToken: '' };
  }

  return toVerificationRecord(doc);
}
