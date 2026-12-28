import type { AuthUser } from '@/features/auth/types/auth.types';
import {
  DEFAULT_STAMP_FONT_SIZES,
  clampStampFontSize,
  type StampTemplate,
} from '@/features/stamps/types/stamp.types';
import type { StampedDocumentRecord } from '@/features/documents/types/document.types';
import type { ManagedUser } from '@/features/users/types/user.types';
import type { AuditAction, AuditLogEntry } from '@/features/audit-logs/types/audit.types';

const STORAGE_KEY = 'emma_cap_local_state_v1';
let memoryPdfCache = new Map<string, string>();
let memoryFallbackState: LocalDbState | null = null;

export interface LocalDbState {
  stamps: StampTemplate[];
  users: ManagedUser[];
  documents: StampedDocumentRecord[];
  auditLogs: AuditLogEntry[];
  sessionUserId: string | null;
}

const INITIAL_STAMPS: StampTemplate[] = [
  {
    id: 'stp-resmi-01',
    code: 'CAP-RESMI-01',
    name: 'Cap Resmi Organisasi',
    organizationLine: 'SEKRETARIAT RESMI',
    subtitleLine: 'TERVERIFIKASI DIGITAL',
    shape: 'circle',
    inkColor: '#9E0B0F',
    nameFontFamily: 'Cinzel',
    organizationFontFamily: 'Inter',
    subtitleFontFamily: 'JetBrains Mono',
    nameFontSize: DEFAULT_STAMP_FONT_SIZES.nameFontSize,
    organizationFontSize: DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
    subtitleFontSize: DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
    active: true,
    allowDynamicText: true,
    createdAt: '2026-01-01T08:00:00.000Z',
    updatedAt: '2026-01-01T08:00:00.000Z',
  },
  {
    id: 'stp-keuangan-02',
    code: 'CAP-KEU-02',
    name: 'Lunas / Verifikasi Keuangan',
    organizationLine: 'DIVISI KEUANGAN',
    subtitleLine: 'LUNAS TERCATAT',
    shape: 'rectangle',
    inkColor: '#1D4ED8',
    nameFontFamily: 'Plus Jakarta Sans',
    organizationFontFamily: 'Inter',
    subtitleFontFamily: 'JetBrains Mono',
    nameFontSize: DEFAULT_STAMP_FONT_SIZES.nameFontSize,
    organizationFontSize: DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
    subtitleFontSize: DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
    active: true,
    allowDynamicText: true,
    createdAt: '2026-01-01T08:05:00.000Z',
    updatedAt: '2026-01-01T08:05:00.000Z',
  },
  {
    id: 'stp-arsip-03',
    code: 'CAP-ARSIP-03',
    name: 'Salinan Resmi Arsip',
    organizationLine: 'UNIT KEARSIPAN',
    subtitleLine: 'SESUAI ASLI',
    shape: 'oval',
    inkColor: '#1F2937',
    nameFontFamily: 'Libre Baskerville',
    organizationFontFamily: 'Inter',
    subtitleFontFamily: 'Space Mono',
    nameFontSize: DEFAULT_STAMP_FONT_SIZES.nameFontSize,
    organizationFontSize: DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
    subtitleFontSize: DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
    active: true,
    allowDynamicText: false,
    createdAt: '2026-01-01T08:10:00.000Z',
    updatedAt: '2026-01-01T08:10:00.000Z',
  },
];

const INITIAL_USERS: ManagedUser[] = [
  {
    id: 'usr-owner-01',
    name: 'Pemilik Organisasi',
    email: 'owner@organisasi.local',
    role: 'OWNER',
    active: true,
    allowedStampIds: ['stp-resmi-01', 'stp-keuangan-02', 'stp-arsip-03'],
    createdAt: '2026-01-01T08:00:00.000Z',
  },
  {
    id: 'usr-operator-01',
    name: 'Operator Dokumen',
    email: 'operator@organisasi.local',
    role: 'OPERATOR',
    active: true,
    allowedStampIds: ['stp-keuangan-02', 'stp-arsip-03'],
    createdAt: '2026-01-01T08:00:00.000Z',
  },
];

function createDefaultState(): LocalDbState {
  return {
    stamps: INITIAL_STAMPS,
    users: INITIAL_USERS,
    documents: [],
    auditLogs: [],
    sessionUserId: null,
  };
}

export function readLocalDb(): LocalDbState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      if (memoryFallbackState) return memoryFallbackState;
      const initial = createDefaultState();
      writeLocalDb(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalDbState>;
    const hydratedDocuments = Array.isArray(parsed.documents)
      ? parsed.documents.map((doc) => ({
          ...doc,
          localPdfBase64: doc.localPdfBase64 ?? memoryPdfCache.get(doc.id),
        }))
      : [];
    return {
      stamps:
        Array.isArray(parsed.stamps)
          ? parsed.stamps.map((raw) => {
            const legacyFont =
              'fontFamily' in raw && typeof raw.fontFamily === 'string'
                ? raw.fontFamily
                : 'Inter';
            return {
              ...raw,
              nameFontFamily: raw.nameFontFamily || legacyFont,
              organizationFontFamily: raw.organizationFontFamily || legacyFont,
              subtitleFontFamily: raw.subtitleFontFamily || legacyFont,
              nameFontSize: clampStampFontSize(
                typeof raw.nameFontSize === 'number'
                  ? raw.nameFontSize
                  : DEFAULT_STAMP_FONT_SIZES.nameFontSize,
                DEFAULT_STAMP_FONT_SIZES.nameFontSize,
              ),
              organizationFontSize: clampStampFontSize(
                typeof raw.organizationFontSize === 'number'
                  ? raw.organizationFontSize
                  : DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
                DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
              ),
              subtitleFontSize: clampStampFontSize(
                typeof raw.subtitleFontSize === 'number'
                  ? raw.subtitleFontSize
                  : DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
                DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
              ),
            };
          })
          : INITIAL_STAMPS,
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : INITIAL_USERS,
      documents: hydratedDocuments,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      sessionUserId: typeof parsed.sessionUserId === 'string' ? parsed.sessionUserId : null,
    };
  } catch {
    return memoryFallbackState ?? createDefaultState();
  }
}

export function writeLocalDb(state: LocalDbState): void {
  memoryFallbackState = state;
  memoryPdfCache = new Map();
  for (const doc of state.documents) {
    if (doc.localPdfBase64) {
      memoryPdfCache.set(doc.id, doc.localPdfBase64);
    }
  }

  const attempts: LocalDbState[] = [
    state,
    {
      ...state,
      documents: state.documents.map((doc, idx) =>
        idx === 0 ? doc : { ...doc, localPdfBase64: undefined },
      ),
    },
    {
      ...state,
      documents: state.documents.map((doc) => ({ ...doc, localPdfBase64: undefined })),
    },
    {
      ...state,
      documents: state.documents.map((doc) => ({ ...doc, localPdfBase64: undefined })),
      auditLogs: state.auditLogs.slice(0, 200),
    },
  ];

  for (const candidate of attempts) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
      return;
    } catch {
      // Coba versi yang lebih ringkas bila quota localStorage penuh karena base64 PDF
    }
  }
}

export function appendLocalAuditLog(
  state: LocalDbState,
  entry: {
    actor: Pick<AuthUser, 'id' | 'name' | 'role'>;
    action: AuditAction;
    targetType: AuditLogEntry['targetType'];
    targetId: string;
    summary: string;
    metadata?: string;
  },
): AuditLogEntry {
  const record: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actorId: entry.actor.id,
    actorName: entry.actor.name,
    actorRole: entry.actor.role,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    summary: entry.summary,
    metadata: entry.metadata,
  };
  state.auditLogs = [record, ...state.auditLogs];
  return record;
}

export function getActiveLocalActor(state: LocalDbState): AuthUser {
  const found = state.users.find((u) => u.id === state.sessionUserId);
  if (found) return found;
  return state.users[0];
}
