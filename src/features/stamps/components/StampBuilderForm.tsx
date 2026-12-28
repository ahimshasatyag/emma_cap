import { useId, useState, type FormEvent } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FontPicker } from './FontPicker';
import { StampPreviewBox } from './StampPreviewBox';
import {
  DEFAULT_STAMP_FONT_SIZES,
  STAMP_FONT_SIZE_MAX,
  STAMP_FONT_SIZE_MIN,
  clampStampFontSize,
  type CreateStampPayload,
  type StampInkColor,
  type StampShape,
} from '../types/stamp.types';

const INK_OPTIONS: { value: StampInkColor; label: string; swatch: string }[] = [
  { value: '#9E0B0F', label: 'Merah Resmi (#9E0B0F)', swatch: '#9E0B0F' },
  { value: '#1D4ED8', label: 'Biru Keuangan (#1D4ED8)', swatch: '#1D4ED8' },
  { value: '#1F2937', label: 'Hitam Arsip (#1F2937)', swatch: '#1F2937' },
];

interface FontSizeInputProps {
  label: string;
  ariaTarget: string;
  value: number;
  fallback: number;
  onChange: (next: number) => void;
}

function FontSizeInput({ label, ariaTarget, value, fallback, onChange }: FontSizeInputProps) {
  const inputId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const displayValue = draft ?? String(value);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-on-surface truncate">
        {label}
      </label>
      <div className="flex h-10 items-center rounded-lg border border-border bg-surface overflow-hidden transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
        <button
          type="button"
          aria-label={`Kurangi ukuran font ${ariaTarget}`}
          disabled={value <= STAMP_FONT_SIZE_MIN}
          onClick={() => {
            setDraft(null);
            onChange(Math.max(STAMP_FONT_SIZE_MIN, value - 1));
          }}
          className="inline-flex h-full w-8 shrink-0 items-center justify-center border-r border-border text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Minus size={13} weight="bold" aria-hidden="true" />
        </button>

        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={(event) => {
            const digitsOnly = event.target.value.replace(/[^\d]/g, '').slice(0, 2);
            setDraft(digitsOnly);
            if (digitsOnly !== '') {
              const parsed = Number(digitsOnly);
              if (Number.isFinite(parsed)) {
                onChange(clampStampFontSize(parsed, fallback));
              }
            }
          }}
          onBlur={() => {
            const parsed = Number(displayValue);
            const clamped = displayValue === '' ? fallback : clampStampFontSize(parsed, fallback);
            onChange(clamped);
            setDraft(null);
          }}
          className="h-full w-full min-w-0 bg-transparent px-1 text-center font-mono text-xs font-medium text-on-surface tabular-nums focus:outline-none"
        />

        <button
          type="button"
          aria-label={`Tambah ukuran font ${ariaTarget}`}
          disabled={value >= STAMP_FONT_SIZE_MAX}
          onClick={() => {
            setDraft(null);
            onChange(Math.min(STAMP_FONT_SIZE_MAX, value + 1));
          }}
          className="inline-flex h-full w-8 shrink-0 items-center justify-center border-l border-border text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Plus size={13} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export interface StampBuilderFormProps {
  loading: boolean;
  embedded?: boolean;
  onCreate: (payload: CreateStampPayload) => Promise<void>;
}

export function StampBuilderForm({
  loading,
  embedded = false,
  onCreate,
}: StampBuilderFormProps) {
  const [name, setName] = useState('');
  const [organizationLine, setOrganizationLine] = useState('');
  const [subtitleLine, setSubtitleLine] = useState('');
  const [nameFontFamily, setNameFontFamily] = useState('Cinzel');
  const [organizationFontFamily, setOrganizationFontFamily] = useState('Inter');
  const [subtitleFontFamily, setSubtitleFontFamily] = useState('JetBrains Mono');
  const [nameFontSize, setNameFontSize] = useState<number>(
    DEFAULT_STAMP_FONT_SIZES.nameFontSize,
  );
  const [organizationFontSize, setOrganizationFontSize] = useState<number>(
    DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
  );
  const [subtitleFontSize, setSubtitleFontSize] = useState<number>(
    DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
  );
  const [shape, setShape] = useState<StampShape>('circle');
  const [inkColor, setInkColor] = useState<StampInkColor>('#9E0B0F');
  const [allowDynamicText, setAllowDynamicText] = useState(true);
  const [error, setError] = useState('');
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));

  const hasDifferentFonts =
    nameFontFamily !== organizationFontFamily || nameFontFamily !== subtitleFontFamily;

  const handleUnifyFonts = () => {
    setOrganizationFontFamily(nameFontFamily);
    setSubtitleFontFamily(nameFontFamily);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 3) {
      setError('Nama cap minimal 3 karakter.');
      return;
    }
    if (organizationLine.trim().length < 2) {
      setError('Baris unit atau organisasi minimal 2 karakter.');
      return;
    }
    setError('');

    try {
      await onCreate({
        name: name.trim(),
        organizationLine: organizationLine.trim(),
        subtitleLine: subtitleLine.trim(),
        nameFontFamily,
        organizationFontFamily,
        subtitleFontFamily,
        nameFontSize: clampStampFontSize(nameFontSize, DEFAULT_STAMP_FONT_SIZES.nameFontSize),
        organizationFontSize: clampStampFontSize(
          organizationFontSize,
          DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
        ),
        subtitleFontSize: clampStampFontSize(
          subtitleFontSize,
          DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
        ),
        shape,
        inkColor,
        allowDynamicText,
      });

      setName('');
      setOrganizationLine('');
      setSubtitleLine('');
      setNameFontSize(DEFAULT_STAMP_FONT_SIZES.nameFontSize);
      setOrganizationFontSize(DEFAULT_STAMP_FONT_SIZES.organizationFontSize);
      setSubtitleFontSize(DEFAULT_STAMP_FONT_SIZES.subtitleFontSize);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan master cap. Silakan coba lagi.',
      );
    }
  };

  const formContent = (
    <form
      onSubmit={handleSubmit}
      className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 xl:grid-cols-[1.3fr_0.7fr] gap-6 items-start"
    >
      <div className="space-y-5">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger bg-danger-container px-3.5 py-2 text-xs font-medium text-on-danger-container"
          >
            {error}
          </p>
        )}

        <div className="space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_112px] gap-3 items-start">
            <Input
              label="Nama Master Cap"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Cap Pengesahan Direksi"
            />
            <FontPicker
              label="Font Nama Cap"
              value={nameFontFamily}
              onChange={setNameFontFamily}
              alignRight
            />
            <FontSizeInput
              label="Ukuran (pt)"
              ariaTarget="Nama Master Cap"
              value={nameFontSize}
              fallback={DEFAULT_STAMP_FONT_SIZES.nameFontSize}
              onChange={setNameFontSize}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_112px] gap-3 items-start">
            <Input
              label="Baris Organisasi / Unit"
              required
              value={organizationLine}
              onChange={(event) => setOrganizationLine(event.target.value)}
              placeholder="Contoh: DIREKSI UTAMA"
            />
            <FontPicker
              label="Font Organisasi / Unit"
              value={organizationFontFamily}
              onChange={setOrganizationFontFamily}
              hideCatalogCount
              alignRight
            />
            <FontSizeInput
              label="Ukuran (pt)"
              ariaTarget="Baris Organisasi / Unit"
              value={organizationFontSize}
              fallback={DEFAULT_STAMP_FONT_SIZES.organizationFontSize}
              onChange={setOrganizationFontSize}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_112px] gap-3 items-start">
            <Input
              label="Teks Bawah Default (Opsional)"
              value={subtitleLine}
              onChange={(event) => setSubtitleLine(event.target.value)}
              placeholder="Kosongkan jika tidak perlu (contoh: SAH & BERLAKU)"
            />
            <FontPicker
              label="Font Teks Bawah"
              value={subtitleFontFamily}
              onChange={setSubtitleFontFamily}
              hideCatalogCount
              alignRight
            />
            <FontSizeInput
              label="Ukuran (pt)"
              ariaTarget="Teks Bawah Default"
              value={subtitleFontSize}
              fallback={DEFAULT_STAMP_FONT_SIZES.subtitleFontSize}
              onChange={setSubtitleFontSize}
            />
          </div>
        </div>

        <div className="space-y-3.5 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Bentuk Bingkai Cap"
              value={shape}
              onChange={(event) => setShape(event.target.value as StampShape)}
              options={[
                { value: 'circle', label: 'Bulat (Resmi)' },
                { value: 'rectangle', label: 'Persegi Panjang (Verifikasi)' },
                { value: 'oval', label: 'Oval (Arsip)' },
                { value: 'none', label: 'Tanpa Bingkai (Teks Saja)' },
              ]}
            />

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">Warna Tinta</span>
              <div className="flex items-center gap-2 pt-1">
                {INK_OPTIONS.map((opt) => {
                  const selected = inkColor === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setInkColor(opt.value)}
                      aria-label={opt.label}
                      aria-pressed={selected}
                      className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors ${selected
                        ? 'border-primary bg-primary-container/35 text-on-surface ring-1 ring-primary'
                        : 'border-border bg-surface text-on-surface-variant hover:bg-elevation-2'
                        }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: opt.swatch }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{opt.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-elevation-1/60 px-3.5 py-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-on-surface">
                Izinkan Tanggal Dinamis
              </p>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                Operator dapat menambahkan tanggal pembubuhan di bawah cap tanpa menghilangkan Teks Bawah Default.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={allowDynamicText}
              aria-label="Izinkan tanggal dinamis pada cap"
              onClick={() => setAllowDynamicText((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                allowDynamicText
                  ? 'border-primary bg-primary'
                  : 'border-border bg-surface-variant'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                  allowDynamicText ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            leftIcon={<Plus size={16} weight="bold" />}
          >
            Simpan Master Cap
          </Button>
          {hasDifferentFonts && (
            <Button type="button" variant="secondary" size="sm" onClick={handleUnifyFonts}>
              Samakan semua font ke {nameFontFamily}
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-3 xl:sticky xl:top-24">
        <StampPreviewBox
          name={name}
          organizationLine={organizationLine}
          subtitleLine={subtitleLine}
          shape={shape}
          inkColor={inkColor}
          nameFontFamily={nameFontFamily}
          organizationFontFamily={organizationFontFamily}
          subtitleFontFamily={subtitleFontFamily}
          nameFontSize={clampStampFontSize(nameFontSize, DEFAULT_STAMP_FONT_SIZES.nameFontSize)}
          organizationFontSize={clampStampFontSize(
            organizationFontSize,
            DEFAULT_STAMP_FONT_SIZES.organizationFontSize,
          )}
          subtitleFontSize={clampStampFontSize(
            subtitleFontSize,
            DEFAULT_STAMP_FONT_SIZES.subtitleFontSize,
          )}
          dynamicDatePreview={allowDynamicText ? todayIso : undefined}
        />
        <dl className="rounded-xl bg-elevation-1 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Organisasi / Unit</dt>
            <dd className="font-mono text-on-surface truncate tabular-nums">
              {organizationFontFamily} · {organizationFontSize}pt
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Nama Cap</dt>
            <dd className="font-mono text-on-surface truncate tabular-nums">
              {nameFontFamily} · {nameFontSize}pt
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Teks Bawah</dt>
            <dd className="font-mono text-on-surface truncate tabular-nums">
              {subtitleLine.trim()
                ? `${subtitleFontFamily} · ${subtitleFontSize}pt`
                : 'Tidak digunakan'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Tanggal Dinamis</dt>
            <dd className="font-mono text-on-surface">
              {allowDynamicText ? 'Diizinkan' : 'Teks tetap'}
            </dd>
          </div>
        </dl>
      </div>
    </form>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <Card padding="none">
      <CardHeader
        title="Stamp Builder"
        description="Rancang master cap baru, atur font dan ukuran tiap baris teks dari Google Fonts, serta uji akurasi tinta."
      />
      {formContent}
    </Card>
  );
}
