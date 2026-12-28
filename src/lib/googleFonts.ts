export type GoogleFontCategory =
  | 'serif'
  | 'sans-serif'
  | 'display'
  | 'handwriting'
  | 'monospace';

export interface GoogleFontItem {
  family: string;
  category: GoogleFontCategory;
  variants: string[];
}

export interface GoogleFontsCatalogResult {
  fonts: GoogleFontItem[];
  source: 'api' | 'fallback';
  error?: string;
}

const SESSION_CACHE_KEY = 'emma_cap_google_fonts_catalog_v1';
const loadedFamilies = new Set<string>(['Inter', 'JetBrains Mono']);
let memoryCatalog: GoogleFontsCatalogResult | null = null;

export const FALLBACK_GOOGLE_FONTS: GoogleFontItem[] = [
  { family: 'Inter', category: 'sans-serif', variants: ['regular', '600', '700'] },
  { family: 'Merriweather', category: 'serif', variants: ['regular', '700'] },
  { family: 'Playfair Display', category: 'serif', variants: ['regular', '600', '700'] },
  { family: 'Cinzel', category: 'serif', variants: ['regular', '600', '700'] },
  { family: 'Libre Baskerville', category: 'serif', variants: ['regular', '700'] },
  { family: 'PT Serif', category: 'serif', variants: ['regular', '700'] },
  { family: 'Lora', category: 'serif', variants: ['regular', '600', '700'] },
  { family: 'Crimson Pro', category: 'serif', variants: ['regular', '600', '700'] },
  { family: 'IBM Plex Sans', category: 'sans-serif', variants: ['regular', '600', '700'] },
  { family: 'Plus Jakarta Sans', category: 'sans-serif', variants: ['regular', '600', '700'] },
  { family: 'Montserrat', category: 'sans-serif', variants: ['regular', '600', '700'] },
  { family: 'Oswald', category: 'sans-serif', variants: ['regular', '600', '700'] },
  { family: 'Roboto Slab', category: 'serif', variants: ['regular', '600', '700'] },
  { family: 'JetBrains Mono', category: 'monospace', variants: ['regular', '600', '700'] },
  { family: 'Space Mono', category: 'monospace', variants: ['regular', '700'] },
  { family: 'IBM Plex Mono', category: 'monospace', variants: ['regular', '600', '700'] },
  { family: 'Bebas Neue', category: 'display', variants: ['regular'] },
  { family: 'Abril Fatface', category: 'display', variants: ['regular'] },
  { family: 'Dancing Script', category: 'handwriting', variants: ['regular', '600', '700'] },
  { family: 'Caveat', category: 'handwriting', variants: ['regular', '600', '700'] },
];

export function getGoogleFontsApiKey(): string {
  return (import.meta.env.VITE_GOOGLE_FONTS_API_KEY ?? '').trim();
}

export async function fetchGoogleFontsCatalog(
  forceRefresh = false,
): Promise<GoogleFontsCatalogResult> {
  if (!forceRefresh && memoryCatalog) {
    return memoryCatalog;
  }

  if (!forceRefresh && typeof sessionStorage !== 'undefined') {
    try {
      const cachedRaw = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as GoogleFontsCatalogResult;
        if (Array.isArray(parsed.fonts) && parsed.fonts.length > 0) {
          memoryCatalog = parsed;
          return parsed;
        }
      }
    } catch {
      // Abaikan cache yang rusak
    }
  }

  const apiKey = getGoogleFontsApiKey();
  const endpoints: Array<{ url: string; viaProxy: boolean }> = apiKey
    ? [
        {
          url: `https://www.googleapis.com/webfonts/v1/webfonts?key=${encodeURIComponent(
            apiKey,
          )}&sort=popularity`,
          viaProxy: false,
        },
        { url: '/api/google-fonts', viaProxy: true },
      ]
    : [{ url: '/api/google-fonts', viaProxy: true }];

  let lastErrorMessage =
    'VITE_GOOGLE_FONTS_API_KEY belum diisi di Environment Variables Vercel. Menampilkan daftar font bawaan.';

  for (const target of endpoints) {
    try {
      const response = await fetch(target.url);
      const contentType = response.headers.get('content-type') ?? '';

      if (!contentType.includes('application/json')) {
        if (target.viaProxy && !apiKey) {
          lastErrorMessage =
            'VITE_GOOGLE_FONTS_API_KEY belum diisi (tambahkan di Environment Variables Vercel lalu redeploy). Menampilkan daftar font bawaan.';
        }
        continue;
      }

      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try {
          const body = (await response.json()) as {
            error?: string | { message?: string };
          };
          if (typeof body?.error === 'string' && body.error.trim()) {
            detail = body.error.trim();
          } else if (
            body?.error &&
            typeof body.error === 'object' &&
            body.error.message
          ) {
            detail = body.error.message;
          }
        } catch {
          // Pertahankan kode status HTTP
        }
        throw new Error(detail);
      }

      const data = (await response.json()) as {
        items?: Array<{ family?: string; category?: string; variants?: string[] }>;
      };

      const items = (data.items ?? [])
        .filter((item): item is { family: string; category: GoogleFontCategory; variants?: string[] } =>
          Boolean(item.family && item.category),
        )
        .map((item) => ({
          family: item.family,
          category: normalizeCategory(item.category),
          variants: Array.isArray(item.variants) ? item.variants : ['regular'],
        }));

      if (items.length === 0) {
        throw new Error('Katalog Google Fonts API mengembalikan daftar kosong.');
      }

      const result: GoogleFontsCatalogResult = {
        fonts: items,
        source: 'api',
      };
      memoryCatalog = result;

      try {
        sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(result));
      } catch {
        // Abaikan jika quota sessionStorage penuh
      }

      return result;
    } catch (err) {
      lastErrorMessage =
        err instanceof Error
          ? `Gagal memuat Google Fonts API (${err.message}). Menampilkan daftar font bawaan.`
          : 'Gagal terhubung ke Google Fonts API. Menampilkan daftar font bawaan.';
    }
  }

  return {
    fonts: FALLBACK_GOOGLE_FONTS,
    source: 'fallback',
    error: lastErrorMessage,
  };
}

function normalizeCategory(raw: string): GoogleFontCategory {
  if (
    raw === 'serif' ||
    raw === 'sans-serif' ||
    raw === 'display' ||
    raw === 'handwriting' ||
    raw === 'monospace'
  ) {
    return raw;
  }
  return 'sans-serif';
}

/**
 * Menyuntikkan stylesheet Google Fonts ke <head> secara on-demand dan terdeduplikasi.
 */
export function loadGoogleFontStylesheet(family?: string): void {
  const clean = family?.trim();
  if (!clean || typeof document === 'undefined') return;
  if (loadedFamilies.has(clean)) return;

  const existing = document.querySelector<HTMLLinkElement>(
    `link[data-google-font="${CSS.escape(clean)}"]`,
  );
  if (existing) {
    loadedFamilies.add(clean);
    return;
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.googleFont = clean;
  const encodedFamily = clean.replace(/\s+/g, '+');
  link.href = `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@400;600;700&display=swap`;
  document.head.appendChild(link);
  loadedFamilies.add(clean);
}

/**
 * Menunggu font tersedia di browser sebelum dirender ke kanvas untuk penyematan PDF.
 */
export async function ensureGoogleFontReady(family?: string): Promise<void> {
  const clean = family?.trim();
  if (!clean || typeof document === 'undefined') return;
  loadGoogleFontStylesheet(clean);

  if (!('fonts' in document)) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`700 20px "${clean}"`),
        document.fonts.load(`600 16px "${clean}"`),
        document.fonts.load(`400 16px "${clean}"`),
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1800)),
    ]);
  } catch {
    // Tetap lanjut dengan fallback bila browser menolak pemuatan font
  }
}

export function formatFontFamilyCss(family?: string): string {
  const clean = family?.trim();
  if (!clean) return 'var(--font-sans)';
  return `"${clean.replace(/"/g, '')}", var(--font-sans)`;
}

/**
 * Stack font aman untuk Canvas 2D (`ctx.font` tidak mendukung CSS `var(...)`).
 */
export function formatCanvasFontFamily(family?: string): string {
  const clean = family?.trim();
  if (!clean) return 'Inter, Arial, Helvetica, sans-serif';
  return `"${clean.replace(/"/g, '')}", Inter, Arial, Helvetica, sans-serif`;
}
