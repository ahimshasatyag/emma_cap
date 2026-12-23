import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import {
  appendLocalAuditLog,
  getActiveLocalActor,
  readLocalDb,
  writeLocalDb,
} from '@/lib/localStore';
import {
  base64ToUint8Array,
  embedStampsIntoPdf,
  uint8ArrayToBase64,
} from '@/lib/pdfStamper';
import { computeSha256Hex } from '@/lib/sha256';
import type {
  FinalizeDocumentPayload,
  RevokeDocumentPayload,
  StampedDocumentRecord,
} from '../types/document.types';

export async function fetchDocuments(): Promise<StampedDocumentRecord[]> {
  if (hasRemoteApi()) {
    return apiRequest<StampedDocumentRecord[]>('/documents');
  }
  const db = readLocalDb();
  return db.documents;
}

export async function finalizeDocument(
  payload: FinalizeDocumentPayload,
): Promise<StampedDocumentRecord> {
  if (hasRemoteApi()) {
    return apiRequest<StampedDocumentRecord>('/documents/finalize', {
      method: 'POST',
      body: {
        title: payload.title,
        fileName: payload.fileName,
        pageCount: payload.pageCount,
        placements: payload.placements,
      },
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const seq = String(db.documents.length + 1).padStart(4, '0');
  const year = new Date().getFullYear();
  const documentNumber = `DOC-${year}-${seq}`;
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const verifyToken = `VRF-${year}-${seq}-${randomPart}`;
  const stampedBytes = await embedStampsIntoPdf(
    payload.sourcePdfBytes,
    payload.placements,
    verifyToken,
  );
  const sha256 = await computeSha256Hex(stampedBytes);

  const stampNames = Array.from(
    new Set(
      payload.placements.map((p) => (p.kind === 'qr' ? 'QR Verifikasi' : p.label)),
    ),
  );

  const safeFileName = payload.fileName.toLowerCase().endsWith('.pdf')
    ? payload.fileName.replace(/\.pdf$/i, '-bercap.pdf')
    : `${payload.fileName}-bercap.pdf`;

  const record: StampedDocumentRecord = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    documentNumber,
    title: payload.title.trim(),
    fileName: safeFileName,
    fileSizeBytes: stampedBytes.byteLength,
    pageCount: payload.pageCount,
    sha256,
    verifyToken,
    status: 'VALID',
    stampNames,
    placements: payload.placements,
    createdById: actor.id,
    createdByName: actor.name,
    createdAt: new Date().toISOString(),
    localPdfBase64:
      stampedBytes.byteLength <= 3_500_000 ? uint8ArrayToBase64(stampedBytes) : undefined,
  };

  db.documents = [record, ...db.documents];
  appendLocalAuditLog(db, {
    actor,
    action: 'DOCUMENT_FINALIZED',
    targetType: 'DOCUMENT',
    targetId: record.documentNumber,
    summary: `Finalisasi dokumen "${record.title}" dengan ${payload.placements.length} elemen cap/QR`,
    metadata: `sha256=${sha256.slice(0, 16)}... token=${verifyToken}`,
  });
  writeLocalDb(db);

  return record;
}

export async function revokeDocument(
  payload: RevokeDocumentPayload,
): Promise<StampedDocumentRecord> {
  if (hasRemoteApi()) {
    return apiRequest<StampedDocumentRecord>(`/documents/${payload.documentId}/revoke`, {
      method: 'POST',
      body: { reason: payload.reason },
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const target = db.documents.find((d) => d.id === payload.documentId);
  if (!target) {
    throw new Error('Dokumen tidak ditemukan.');
  }

  const updated: StampedDocumentRecord = {
    ...target,
    status: 'REVOKED',
    revokedAt: new Date().toISOString(),
    revokedByName: actor.name,
    revokeReason: payload.reason.trim(),
  };

  db.documents = db.documents.map((d) => (d.id === updated.id ? updated : d));
  appendLocalAuditLog(db, {
    actor,
    action: 'DOCUMENT_REVOKED',
    targetType: 'DOCUMENT',
    targetId: updated.documentNumber,
    summary: `Mencabut dokumen "${updated.title}"`,
    metadata: `alasan=${updated.revokeReason}`,
  });
  writeLocalDb(db);

  return updated;
}

export function createStampedPdfBlobUrl(doc: StampedDocumentRecord): string | null {
  if (!doc.localPdfBase64) return null;
  const bytes = base64ToUint8Array(doc.localPdfBase64);
  const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export function triggerStampedPdfDownload(doc: StampedDocumentRecord): boolean {
  const url = createStampedPdfBlobUrl(doc);
  if (!url) return false;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = doc.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
