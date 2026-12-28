import { useState } from 'react';
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  FloppyDisk,
  Layout,
  Plus,
  SealCheck,
  Trash,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatPdfCoordsLabel, type RectBox } from '@/lib/coords';
import { STAMP_SHAPE_LABELS, type StampTemplate } from '@/features/stamps/types/stamp.types';
import type { DocumentTemplate } from '@/features/templates/types/template.types';
import type { StampPlacementItem } from '../types/document.types';

export interface StampToolboxProps {
  permittedStamps: StampTemplate[];
  templates: DocumentTemplate[];
  activeTemplateId: string | null;
  selectedPlacement: StampPlacementItem | null;
  totalPlacements: number;
  onAddStamp: (stamp: StampTemplate, dynamicText?: string) => void;
  onApplyTemplate: (template: DocumentTemplate, dynamicText?: string) => void;
  onOpenSaveTemplate: () => void;
  onUpdatePdfRect: (id: string, patch: Partial<RectBox>) => void;
  onUpdateProps: (
    id: string,
    patch: Partial<Pick<StampPlacementItem, 'rotation' | 'opacity' | 'dynamicText'>>,
  ) => void;
  onRemovePlacement: (id: string) => void;
  onOpenFinalize: () => void;
}

export function StampToolbox({
  permittedStamps,
  templates,
  activeTemplateId,
  selectedPlacement,
  totalPlacements,
  onAddStamp,
  onApplyTemplate,
  onOpenSaveTemplate,
  onUpdatePdfRect,
  onUpdateProps,
  onRemovePlacement,
  onOpenFinalize,
}: StampToolboxProps) {
  const [dynamicText, setDynamicText] = useState(
    () => new Date().toISOString().slice(0, 10),
  );

  return (
    <aside
      aria-label="Panel alat pembubuhan cap"
      className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-surface flex flex-col"
    >
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {templates.length > 0 && (
          <section className="space-y-2 rounded-xl border border-border bg-elevation-1/55 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
              <Layout size={14} weight="bold" className="text-primary shrink-0" aria-hidden="true" />
              <span>Template Tata Letak</span>
            </div>
            <Select
              aria-label="Terapkan template tata letak dokumen"
              value={activeTemplateId ?? ''}
              onChange={(event) => {
                const chosen = templates.find((item) => item.id === event.target.value);
                if (chosen) {
                  onApplyTemplate(chosen, dynamicText);
                }
              }}
              options={[
                { value: '', label: 'Pilih template dokumen rutin...' },
                ...templates.map((tpl) => ({
                  value: tpl.id,
                  label: `${tpl.name} (${tpl.slots.length} cap)`,
                })),
              ]}
            />
          </section>
        )}

        <section className="space-y-2.5">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">Cap Digital</h2>
          </div>

          <Input
            label="Tanggal Dinamis"
            type="date"
            value={dynamicText}
            onChange={(event) => setDynamicText(event.target.value)}
          />

          {permittedStamps.length === 0 ? (
            <div className="rounded-lg border border-border bg-elevation-1 p-3 text-xs text-on-surface-variant">
              Akun Anda belum memiliki izin cap aktif. Hubungi Owner untuk mengaktifkan izin cap.
            </div>
          ) : (
            <div className="space-y-2">
              {permittedStamps.map((stamp) => (
                <button
                  key={stamp.id}
                  type="button"
                  onClick={() => onAddStamp(stamp, dynamicText)}
                  className="w-full rounded-xl border border-border bg-surface p-3 text-left transition-colors hover:border-outline hover:bg-elevation-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: stamp.inkColor,
                        color: stamp.inkColor,
                      }}
                      aria-hidden="true"
                    >
                      <SealCheck size={16} weight="bold" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-on-surface">
                        {stamp.name}
                      </p>
                      <p className="truncate text-[11px] font-mono text-on-surface-variant">
                        {stamp.code} ({STAMP_SHAPE_LABELS[stamp.shape]})
                      </p>
                    </div>
                  </div>
                  <Plus size={16} weight="bold" className="shrink-0 text-on-surface-variant" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

        </section>

        <section className="border-t border-border pt-4 space-y-3">
          <h2 className="text-sm font-semibold text-on-surface">Properti Elemen Terpilih</h2>

          {!selectedPlacement ? (
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Pilih salah satu cap di atas halaman PDF untuk mengatur koordinat, ukuran, rotasi, atau menghapusnya.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-elevation-1 px-3 py-2 space-y-1">
                <p className="text-xs font-semibold text-on-surface truncate">
                  {selectedPlacement.label}
                </p>
                <p className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                  {formatPdfCoordsLabel(selectedPlacement.pdfRect)}
                </p>
              </div>

              {selectedPlacement.allowDynamicText && (
                <Input
                  label="Tanggal pada Cap"
                  type="date"
                  value={selectedPlacement.dynamicText ?? ''}
                  onChange={(event) =>
                    onUpdateProps(selectedPlacement.id, {
                      dynamicText: event.target.value,
                    })
                  }
                />
              )}

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Lebar (pt)"
                  type="number"
                  min={36}
                  max={360}
                  value={Math.round(selectedPlacement.pdfRect.width)}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isFinite(next) && next >= 36) {
                      onUpdatePdfRect(selectedPlacement.id, { width: next });
                    }
                  }}
                />
                <Input
                  label="Tinggi (pt)"
                  type="number"
                  min={36}
                  max={360}
                  value={Math.round(selectedPlacement.pdfRect.height)}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isFinite(next) && next >= 36) {
                      onUpdatePdfRect(selectedPlacement.id, { height: next });
                    }
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="stamp-rotation-range" className="font-medium text-on-surface">
                    Rotasi
                  </label>
                  <span className="font-mono text-on-surface-variant tabular-nums">
                    {selectedPlacement.rotation}°
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Putar kiri 15 derajat"
                    onClick={() =>
                      onUpdateProps(selectedPlacement.id, {
                        rotation: selectedPlacement.rotation - 15,
                      })
                    }
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-on-surface hover:bg-elevation-2"
                  >
                    <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />
                  </button>
                  <input
                    id="stamp-rotation-range"
                    type="range"
                    min={-180}
                    max={180}
                    value={selectedPlacement.rotation}
                    onChange={(event) =>
                      onUpdateProps(selectedPlacement.id, {
                        rotation: Number(event.target.value),
                      })
                    }
                    className="flex-1"
                  />
                  <button
                    type="button"
                    aria-label="Putar kanan 15 derajat"
                    onClick={() =>
                      onUpdateProps(selectedPlacement.id, {
                        rotation: selectedPlacement.rotation + 15,
                      })
                    }
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-on-surface hover:bg-elevation-2"
                  >
                    <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="stamp-opacity-range" className="font-medium text-on-surface">
                    Opasitas Tinta
                  </label>
                  <span className="font-mono text-on-surface-variant tabular-nums">
                    {Math.round(selectedPlacement.opacity * 100)}%
                  </span>
                </div>
                <input
                  id="stamp-opacity-range"
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={selectedPlacement.opacity}
                  onChange={(event) =>
                    onUpdateProps(selectedPlacement.id, {
                      opacity: Number(event.target.value),
                    })
                  }
                  className="w-full"
                />
              </div>

              <Button
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => onRemovePlacement(selectedPlacement.id)}
                leftIcon={<Trash size={15} weight="regular" />}
              >
                Hapus Elemen Terpilih
              </Button>
            </div>
          )}
        </section>
      </div>

      <div className="border-t border-border bg-elevation-1 p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-on-surface-variant">
          <span>Total elemen ditempatkan</span>
          <span className="font-mono font-semibold text-on-surface tabular-nums">
            {totalPlacements}
          </span>
        </div>
        {totalPlacements > 0 && (
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={onOpenSaveTemplate}
            leftIcon={<FloppyDisk size={15} weight="regular" />}
          >
            Simpan Posisi sebagai Template
          </Button>
        )}
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={totalPlacements === 0}
          onClick={onOpenFinalize}
        >
          Finalisasi Dokumen
        </Button>
      </div>
    </aside>
  );
}
