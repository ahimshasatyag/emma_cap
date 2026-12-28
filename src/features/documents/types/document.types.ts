import type { DocumentStatus } from '@/types/common.types';
import type { StampShape } from '@/features/stamps/types/stamp.types';
import type { RectBox } from '@/lib/coords';

export interface StampPlacementItem {
  id: string;
  kind: 'stamp' | 'qr';
  pageNumber: number;
  stampId?: string;
  label: string;
  dynamicText?: string;
  allowDynamicText?: boolean;
  inkColor: string;
  shape?: StampShape;
  nameFontFamily?: string;
  organizationFontFamily?: string;
  subtitleFontFamily?: string;
  nameFontSize?: number;
  organizationFontSize?: number;
  subtitleFontSize?: number;
  organizationLine?: string;
  subtitleLine?: string;
  /** Koordinat asli PDF (origin kiri-bawah, pt 72 DPI) */
  pdfRect: RectBox;
  rotation: number;
  opacity: number;
}

export interface StampedDocumentRecord {
  id: string;
  documentNumber: string;
  title: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  sha256: string;
  verifyToken: string;
  status: DocumentStatus;
  stampNames: string[];
  placements: StampPlacementItem[];
  createdById: string;
  createdByName: string;
  createdAt: string;
  revokedAt?: string;
  revokedByName?: string;
  revokeReason?: string;
  /** Base64 data URL lokal untuk unduh langsung saat mode lokal aktif */
  localPdfBase64?: string;
}

export interface FinalizeDocumentPayload {
  title: string;
  fileName: string;
  pageCount: number;
  sourcePdfBytes: Uint8Array;
  placements: StampPlacementItem[];
}

export interface RevokeDocumentPayload {
  documentId: string;
  reason: string;
}
