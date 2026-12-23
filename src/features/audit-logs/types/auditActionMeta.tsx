import type { ReactNode } from 'react';
import {
  CheckCircle,
  Info,
  SignIn,
  SignOut,
  Warning,
  XCircle,
} from '@phosphor-icons/react';
import type { AuditAction } from './audit.types';

export interface AuditActionMeta {
  value: AuditAction;
  label: string;
  shortLabel: string;
  description: string;
  iconClassName: string;
  icon: ReactNode;
}

export const AUDIT_ACTION_META: Record<AuditAction, AuditActionMeta> = {
  DOCUMENT_FINALIZED: {
    value: 'DOCUMENT_FINALIZED',
    label: 'Finalisasi Dokumen',
    shortLabel: 'Finalisasi',
    description: 'Cap disematkan permanen dengan SHA-256',
    iconClassName: 'text-success',
    icon: <CheckCircle size={16} weight="regular" />,
  },
  DOCUMENT_REVOKED: {
    value: 'DOCUMENT_REVOKED',
    label: 'Pencabutan Dokumen',
    shortLabel: 'Pencabutan',
    description: 'Status dokumen diubah menjadi DICABUT',
    iconClassName: 'text-danger',
    icon: <XCircle size={16} weight="regular" />,
  },
  STAMP_CREATED: {
    value: 'STAMP_CREATED',
    label: 'Master Cap Baru',
    shortLabel: 'Cap Baru',
    description: 'Template cap organisasi ditambahkan',
    iconClassName: 'text-info',
    icon: <Info size={16} weight="regular" />,
  },
  STAMP_STATUS_CHANGED: {
    value: 'STAMP_STATUS_CHANGED',
    label: 'Status Cap Diubah',
    shortLabel: 'Status Cap',
    description: 'Aktivasi atau penonaktifan master cap',
    iconClassName: 'text-warning',
    icon: <Warning size={16} weight="regular" />,
  },
  USER_CREATED: {
    value: 'USER_CREATED',
    label: 'Akun Baru',
    shortLabel: 'Akun Baru',
    description: 'Penambahan akun individu staf baru',
    iconClassName: 'text-info',
    icon: <Info size={16} weight="regular" />,
  },
  USER_PERMISSION_UPDATED: {
    value: 'USER_PERMISSION_UPDATED',
    label: 'Izin Cap Diubah',
    shortLabel: 'Izin Cap',
    description: 'Pembaruan hak akses cap untuk Operator',
    iconClassName: 'text-warning',
    icon: <Warning size={16} weight="regular" />,
  },
  USER_STATUS_CHANGED: {
    value: 'USER_STATUS_CHANGED',
    label: 'Status Akun Diubah',
    shortLabel: 'Status Akun',
    description: 'Aktivasi atau penonaktifan akun staf',
    iconClassName: 'text-warning',
    icon: <Warning size={16} weight="regular" />,
  },
  LOGIN: {
    value: 'LOGIN',
    label: 'Login Akun',
    shortLabel: 'Masuk',
    description: 'Pengguna masuk ke ruang kerja',
    iconClassName: 'text-on-surface-variant',
    icon: <SignIn size={16} weight="regular" />,
  },
  LOGOUT: {
    value: 'LOGOUT',
    label: 'Logout Akun',
    shortLabel: 'Keluar',
    description: 'Pengguna keluar dari sesi aktif',
    iconClassName: 'text-on-surface-variant',
    icon: <SignOut size={16} weight="regular" />,
  },
};

export const AUDIT_ACTION_LIST: AuditActionMeta[] = Object.values(AUDIT_ACTION_META);
