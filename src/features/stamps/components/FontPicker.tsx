import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowClockwise,
  CaretDown,
  Check,
  MagnifyingGlass,
  TextAa,
} from '@phosphor-icons/react';
import { Spinner } from '@/components/ui/Spinner';
import { useDebounce } from '@/hooks/useDebounce';
import {
  fetchGoogleFontsCatalog,
  formatFontFamilyCss,
  loadGoogleFontStylesheet,
  type GoogleFontCategory,
} from '@/lib/googleFonts';
import { cn } from '@/lib/cn';

const CATEGORY_TABS: { value: GoogleFontCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'serif', label: 'Serif' },
  { value: 'sans-serif', label: 'Sans' },
  { value: 'display', label: 'Display' },
  { value: 'monospace', label: 'Mono' },
  { value: 'handwriting', label: 'Skrip' },
];

const PAGE_STEP = 40;

export interface FontPickerProps {
  value: string;
  onChange: (family: string) => void;
  label?: string;
  hideCatalogCount?: boolean;
  alignRight?: boolean;
}

export function FontPicker({
  value,
  onChange,
  label = 'Font Teks Cap (Google Fonts)',
  alignRight = false,
}: FontPickerProps) {
  const triggerId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<GoogleFontCategory | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const debouncedSearch = useDebounce(search, 160);

  const {
    data: catalog,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['google-fonts-catalog'],
    queryFn: () => fetchGoogleFontsCatalog(false),
    staleTime: 1000 * 60 * 60, // 1 jam
  });

  // Muat stylesheet font aktif agar tombol trigger & pratinjau langsung memakai font terpilih
  useEffect(() => {
    loadGoogleFontStylesheet(value);
  }, [value]);

  // Tutup panel pada klik di luar atau tombol Escape
  useEffect(() => {
    if (!open) return;

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const filteredFonts = useMemo(() => {
    const fonts = catalog?.fonts ?? [];
    const query = debouncedSearch.trim().toLowerCase();
    return fonts.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!query) return true;
      return item.family.toLowerCase().includes(query);
    });
  }, [catalog?.fonts, debouncedSearch, category]);

  const displayedFonts = useMemo(
    () => filteredFonts.slice(0, visibleCount),
    [filteredFonts, visibleCount],
  );

  // Muat 12 font teratas yang sedang tampil saat panel dibuka agar pratinjau tipografi terasa langsung
  useEffect(() => {
    if (!open) return;
    displayedFonts.slice(0, 12).forEach((item) => {
      loadGoogleFontStylesheet(item.family);
    });
  }, [open, displayedFonts]);

  const selectedMeta = useMemo(
    () => (catalog?.fonts ?? []).find((f) => f.family === value),
    [catalog?.fonts, value],
  );

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={triggerId} className="text-sm font-medium text-on-surface truncate">
          {label}
        </label>
      </div>

      <button
        id={triggerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-left text-sm text-on-surface',
          'flex items-center justify-between gap-2 transition-colors duration-150',
          open
            ? 'border-primary ring-2 ring-primary/25'
            : 'border-border hover:border-outline',
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <TextAa size={16} weight="regular" className="shrink-0 text-on-surface-variant" aria-hidden="true" />
          <span
            className="truncate font-medium"
            style={{ fontFamily: formatFontFamilyCss(value) }}
          >
            {value || 'Inter'}
          </span>
          {selectedMeta && (
            <span className="rounded bg-elevation-2 px-1.5 py-0.5 text-[10px] font-mono text-on-surface-variant shrink-0">
              {selectedMeta.category}
            </span>
          )}
        </span>
        <CaretDown
          size={16}
          weight="bold"
          aria-hidden="true"
          className={cn(
            'shrink-0 text-on-surface-variant transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            'absolute top-full z-40 mt-1.5 w-full min-w-[280px] sm:w-[320px] rounded-xl border border-border bg-surface shadow-xl overflow-hidden',
            alignRight ? 'right-0' : 'left-0',
          )}
        >
          <div className="border-b border-border bg-elevation-1 p-3 space-y-2.5">
            <div className="relative flex items-center">
              <MagnifyingGlass
                size={15}
                weight="regular"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-on-surface-variant"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleCount(PAGE_STEP);
                }}
                placeholder="Cari font Google (contoh: Cinzel, Merriweather, Oswald)..."
                aria-label="Cari nama Google Font"
                className="min-h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
              />
            </div>

            <div role="tablist" aria-label="Kategori font" className="flex flex-wrap gap-1">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(tab.value);
                      setVisibleCount(PAGE_STEP);
                    }}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface text-on-surface-variant border border-border hover:bg-elevation-2',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {catalog?.error && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-container px-2.5 py-1.5 text-[11px] text-on-warning-container">
                <span className="leading-snug">{catalog.error}</span>
                <button
                  type="button"
                  onClick={() => {
                    void fetchGoogleFontsCatalog(true).then(() => refetch());
                  }}
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 shrink-0"
                >
                  <ArrowClockwise size={12} weight="bold" aria-hidden="true" />
                  <span>Coba lagi</span>
                </button>
              </div>
            )}
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-label="Daftar pilihan Google Fonts"
            className="max-h-64 overflow-y-auto divide-y divide-border/50"
          >
            {isLoading || isFetching ? (
              <div className="py-8 flex justify-center">
                <Spinner size="sm" label="Memuat katalog Google Fonts API..." />
              </div>
            ) : displayedFonts.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-on-surface-variant">
                Tidak ada font yang cocok dengan kata kunci "{search}".
              </p>
            ) : (
              <>
                {displayedFonts.map((font) => {
                  const isSelected = font.family === value;
                  return (
                    <button
                      key={font.family}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => loadGoogleFontStylesheet(font.family)}
                      onFocus={() => loadGoogleFontStylesheet(font.family)}
                      onClick={() => {
                        loadGoogleFontStylesheet(font.family);
                        onChange(font.family);
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors',
                        isSelected
                          ? 'bg-primary-container/45 text-on-primary-container'
                          : 'hover:bg-elevation-1 text-on-surface',
                      )}
                    >
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium"
                          style={{ fontFamily: formatFontFamilyCss(font.family) }}
                        >
                          {font.family}
                        </p>
                        <p className="text-[11px] font-mono text-on-surface-variant">
                          {font.category}
                        </p>
                      </div>
                      {isSelected && (
                        <Check size={16} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}

                {filteredFonts.length > visibleCount && (
                  <div className="p-2 text-center bg-elevation-1">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2"
                    >
                      Tampilkan lebih banyak ({filteredFonts.length - visibleCount} tersisa)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
