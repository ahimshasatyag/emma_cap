import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import {
  appendLocalAuditLog,
  getActiveLocalActor,
  readLocalDb,
  writeLocalDb,
} from '@/lib/localStore';
import {
  DOCUMENT_TEMPLATE_CATEGORY_LABELS,
  type DocumentTemplate,
  type SaveDocumentTemplatePayload,
} from '../types/template.types';

export async function fetchDocumentTemplates(): Promise<DocumentTemplate[]> {
  if (hasRemoteApi()) {
    return apiRequest<DocumentTemplate[]>('/templates');
  }
  return readLocalDb().templates;
}

export async function createDocumentTemplate(
  payload: SaveDocumentTemplatePayload,
): Promise<DocumentTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<DocumentTemplate>('/templates', {
      method: 'POST',
      body: payload,
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const seq = String(db.templates.length + 1).padStart(2, '0');
  const now = new Date().toISOString();

  const created: DocumentTemplate = {
    id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    code: `TPL-DOK-${seq}`,
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    pageWidth: payload.pageWidth || 595.28,
    pageHeight: payload.pageHeight || 841.89,
    pageCount: payload.pageCount,
    basePdfFileName: payload.basePdfFileName,
    basePdfBase64: payload.basePdfBase64,
    slots: payload.slots,
    createdByName: actor.name,
    createdAt: now,
    updatedAt: now,
  };

  db.templates = [created, ...db.templates];
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_CREATED',
    targetType: 'DOCUMENT',
    targetId: created.code,
    summary: `Menyimpan template dokumen "${created.name}" (${DOCUMENT_TEMPLATE_CATEGORY_LABELS[created.category]})`,
    metadata: `slot=${created.slots.length}`,
  });
  writeLocalDb(db);

  return created;
}

export async function updateDocumentTemplate(
  templateId: string,
  payload: SaveDocumentTemplatePayload,
): Promise<DocumentTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<DocumentTemplate>(`/templates/${templateId}`, {
      method: 'PUT',
      body: payload,
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.templates.find((item) => item.id === templateId);
  if (!existing) {
    throw new Error('Template dokumen tidak ditemukan.');
  }

  const updated: DocumentTemplate = {
    ...existing,
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    pageWidth: payload.pageWidth || existing.pageWidth,
    pageHeight: payload.pageHeight || existing.pageHeight,
    pageCount: payload.pageCount ?? existing.pageCount,
    basePdfFileName: payload.basePdfFileName,
    basePdfBase64: payload.basePdfBase64,
    slots: payload.slots,
    updatedAt: new Date().toISOString(),
  };

  db.templates = db.templates.map((item) => (item.id === templateId ? updated : item));
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_STATUS_CHANGED',
    targetType: 'DOCUMENT',
    targetId: updated.code,
    summary: `Memperbarui tata letak template "${updated.name}"`,
    metadata: `slot=${updated.slots.length}`,
  });
  writeLocalDb(db);

  return updated;
}

export async function deleteDocumentTemplate(templateId: string): Promise<DocumentTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<DocumentTemplate>(`/templates/${templateId}`, {
      method: 'DELETE',
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.templates.find((item) => item.id === templateId);
  if (!existing) {
    throw new Error('Template dokumen tidak ditemukan.');
  }

  db.templates = db.templates.filter((item) => item.id !== templateId);
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_STATUS_CHANGED',
    targetType: 'DOCUMENT',
    targetId: existing.code,
    summary: `Menghapus template dokumen "${existing.name}"`,
    metadata: 'template_dihapus=true',
  });
  writeLocalDb(db);

  return existing;
}

export async function duplicateDocumentTemplate(
  templateId: string,
): Promise<DocumentTemplate> {
  if (hasRemoteApi()) {
    return apiRequest<DocumentTemplate>(`/templates/${templateId}/duplicate`, {
      method: 'POST',
    });
  }

  const db = readLocalDb();
  const actor = getActiveLocalActor(db);
  const existing = db.templates.find((item) => item.id === templateId);
  if (!existing) {
    throw new Error('Template dokumen tidak ditemukan.');
  }

  const seq = String(db.templates.length + 1).padStart(2, '0');
  const now = new Date().toISOString();
  const stampTs = Date.now();
  const baseName = existing.name.replace(/\s+\(Salinan(?:\s+\d+)?\)$/i, '').trim();
  const existingSalinanCount = db.templates.filter((item) =>
    item.name.toLowerCase().startsWith(`${baseName.toLowerCase()} (salinan`),
  ).length;
  const copyName =
    existingSalinanCount === 0
      ? `${baseName} (Salinan)`
      : `${baseName} (Salinan ${existingSalinanCount + 1})`;

  const duplicated: DocumentTemplate = {
    ...existing,
    id: `tpl-${stampTs}-${Math.random().toString(36).slice(2, 5)}`,
    code: `TPL-DOK-${seq}`,
    name: copyName,
    slots: existing.slots.map((slot, idx) => ({
      ...slot,
      id: `slot-${stampTs}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      pdfRect: { ...slot.pdfRect },
    })),
    createdByName: actor.name,
    createdAt: now,
    updatedAt: now,
  };

  db.templates = [duplicated, ...db.templates];
  appendLocalAuditLog(db, {
    actor,
    action: 'STAMP_CREATED',
    targetType: 'DOCUMENT',
    targetId: duplicated.code,
    summary: `Menduplikasi template "${existing.name}" menjadi "${duplicated.name}"`,
    metadata: `sumber=${existing.code} slot=${duplicated.slots.length}`,
  });
  writeLocalDb(db);

  return duplicated;
}
