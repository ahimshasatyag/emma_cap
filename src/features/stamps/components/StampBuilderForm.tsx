import { useState, type FormEvent } from 'react';
import { Plus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FontPicker } from './FontPicker';
import { StampPreviewBox } from './StampPreviewBox';
import type {
  CreateStampPayload,
  StampInkColor,
  StampShape,
} from '../types/stamp.types';

const INK_OPTIONS: { value: StampInkColor; label: string; swatch: string }[] = [
  { value: '#9E0B0F', label: 'Merah Resmi (#9E0B0F)', swatch: '#9E0B0F' },
  { value: '#1D4ED8', label: 'Biru Keuangan (#1D4ED8)', swatch: '#1D4ED8' },
  { value: '#1F2937', label: 'Hitam Arsip (#1F2937)', swatch: '#1F2937' },
];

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
  const [shape, setShape] = useState<StampShape>('circle');
  const [inkColor, setInkColor] = useState<StampInkColor>('#9E0B0F');
  const [allowDynamicText, setAllowDynamicText] = useState(true);
  const [error, setError] = useState('');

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

    await onCreate({
      name: name.trim(),
      organizationLine: organizationLine.trim(),
      subtitleLine: subtitleLine.trim(),
      nameFontFamily,
      organizationFontFamily,
      subtitleFontFamily,
      shape,
      inkColor,
      allowDynamicText,
    });

    setName('');
    setOrganizationLine('');
    setSubtitleLine('');
  };

  const formContent = (
    <form
      onSubmit={handleSubmit}
      className="px-5 pt-2 pb-6 sm:px-6 grid grid-cols-1 xl:grid-cols-[1.25fr_0.75fr] gap-6 items-start"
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

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_230px] gap-3 items-start">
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_230px] gap-3 items-start">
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_230px] gap-3 items-start">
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

          <label className="flex items-center gap-2.5 text-sm text-on-surface pt-1">
            <input
              type="checkbox"
              checked={allowDynamicText}
              onChange={(event) => setAllowDynamicText(event.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <span>Izinkan operator menambahkan teks dinamis (tanggal / nomor surat)</span>
          </label>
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
        />
        <dl className="rounded-xl bg-elevation-1 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Font Organisasi</dt>
            <dd className="font-mono text-on-surface truncate">{organizationFontFamily}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Font Nama Cap</dt>
            <dd className="font-mono text-on-surface truncate">{nameFontFamily}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-variant">Font Teks Bawah</dt>
            <dd className="font-mono text-on-surface truncate">
              {subtitleLine.trim() ? subtitleFontFamily : 'Tidak digunakan'}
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
        description="Rancang master cap baru, atur font tiap baris teks dari Google Fonts, dan uji akurasi tinta."
      />
      {formContent}
    </Card>
  );
}
