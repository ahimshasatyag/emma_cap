import type { DocumentStatus } from '@/types/common.types';

export interface VerificationRecord {
  found: boolean;
  verifyToken: string;
  documentNumber?: string;
  title?: string;
  fileName?: string;
  pageCount?: number;
  sha256?: string;
  status?: DocumentStatus;
  stampNames?: string[];
  issuedBy?: string;
  issuedAt?: string;
  revokedAt?: string;
  revokedBy?: string;
  revokeReason?: string;
}
