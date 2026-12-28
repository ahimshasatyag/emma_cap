import type { RectBox } from '@/lib/coords';

export type DocumentTemplateCategory =
  | 'SURAT_JALAN'
  | 'FAKTUR_PAJAK'
  | 'SURAT_KETERANGAN'
  | 'INVOICE'
  | 'LAINNYA';

export const DOCUMENT_TEMPLATE_CATEGORY_LABELS: Record<DocumentTemplateCategory, string> = {
  SURAT_JALAN: 'Surat Jalan',
  FAKTUR_PAJAK: 'Faktur Pajak',
  SURAT_KETERANGAN: 'Surat Keterangan',
  INVOICE: 'Invoice / Kwitansi',
  LAINNYA: 'Dokumen Rutin Lainnya',
};

export interface DocumentTemplateSlot {
  id: string;
  stampId: string;
  pageNumber: number;
  /** Koordinat asli PDF (origin kiri-bawah, pt 72 DPI) */
  pdfRect: RectBox;
  rotation: number;
  opacity: number;
}

export interface DocumentTemplate {
  id: string;
  code: string;
  name: string;
  category: DocumentTemplateCategory;
  description: string;
  pageWidth: number;
  pageHeight: number;
  pageCount?: number;
  basePdfFileName?: string;
  basePdfBase64?: string;
  slots: DocumentTemplateSlot[];
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveDocumentTemplatePayload {
  name: string;
  category: DocumentTemplateCategory;
  description: string;
  pageWidth: number;
  pageHeight: number;
  pageCount?: number;
  basePdfFileName?: string;
  basePdfBase64?: string;
  slots: DocumentTemplateSlot[];
}
