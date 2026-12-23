const DEFAULT_MAX_UPLOAD_MB = 10;

export function getMaxUploadMb(): number {
  const raw = import.meta.env.VITE_MAX_UPLOAD_MB;
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_UPLOAD_MB;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validasi tipe MIME, ekstensi, batas ukuran, dan magic bytes header %PDF-.
 */
export async function validatePdfFile(file: File): Promise<FileValidationResult> {
  const maxMb = getMaxUploadMb();
  const maxBytes = maxMb * 1024 * 1024;

  if (file.size === 0) {
    return { valid: false, error: 'Berkas kosong (0 byte). Pilih dokumen PDF yang valid.' };
  }

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Ukuran berkas melebihi batas ${maxMb} MB (${formatFileSize(file.size)}).`,
    };
  }

  const lowerName = file.name.toLowerCase();
  const hasPdfExt = lowerName.endsWith('.pdf');
  const hasPdfMime = file.type === 'application/pdf' || file.type === '';

  if (!hasPdfExt && !hasPdfMime) {
    return {
      valid: false,
      error: 'Format berkas tidak didukung. Hanya dokumen PDF (.pdf) yang diperbolehkan.',
    };
  }

  try {
    const headerSlice = await file.slice(0, 5).arrayBuffer();
    const bytes = new Uint8Array(headerSlice);
    // ASCII "%PDF-" = 0x25 0x50 0x44 0x46 0x2D
    const isPdfMagic =
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d;

    if (!isPdfMagic) {
      return {
        valid: false,
        error: 'Header magic bytes berkas bukan %PDF-. Pastikan berkas adalah dokumen PDF asli.',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'Gagal membaca header berkas. Coba unggah ulang dokumen PDF.',
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
