import { CheckCircle, Prohibit, Trash } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StampPreviewBox } from './StampPreviewBox';
import { STAMP_SHAPE_LABELS, type StampTemplate } from '../types/stamp.types';

export interface StampCardProps {
  stamp: StampTemplate;
  onRequestToggle: (stamp: StampTemplate) => void;
  onRequestDelete: (stamp: StampTemplate) => void;
}

export function StampCard({ stamp, onRequestToggle, onRequestDelete }: StampCardProps) {
  const fontSummary =
    stamp.nameFontFamily === stamp.organizationFontFamily &&
    stamp.nameFontFamily === stamp.subtitleFontFamily
      ? stamp.nameFontFamily
      : `${stamp.nameFontFamily} + ${stamp.organizationFontFamily}`;

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-elevation-1/55 p-4 transition-colors hover:border-outline-variant">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-on-surface-variant">{stamp.code}</p>
            <h3 className="mt-0.5 text-sm font-semibold text-on-surface truncate">{stamp.name}</h3>
          </div>
          <Badge
            tone={stamp.active ? 'success' : 'neutral'}
            icon={
              stamp.active ? (
                <CheckCircle size={13} weight="fill" />
              ) : (
                <Prohibit size={13} weight="fill" />
              )
            }
          >
            {stamp.active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        </div>

        <StampPreviewBox
          name={stamp.name}
          organizationLine={stamp.organizationLine}
          subtitleLine={stamp.subtitleLine}
          shape={stamp.shape}
          inkColor={stamp.inkColor}
          nameFontFamily={stamp.nameFontFamily}
          organizationFontFamily={stamp.organizationFontFamily}
          subtitleFontFamily={stamp.subtitleFontFamily}
          nameFontSize={stamp.nameFontSize}
          organizationFontSize={stamp.organizationFontSize}
          subtitleFontSize={stamp.subtitleFontSize}
          compact
        />

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <div>
            <dt className="text-[11px] text-on-surface-variant">Bentuk</dt>
            <dd className="font-medium text-on-surface">{STAMP_SHAPE_LABELS[stamp.shape]}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-on-surface-variant">Tinta</dt>
            <dd className="inline-flex items-center gap-1.5 font-mono text-on-surface">
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: stamp.inkColor }}
                aria-hidden="true"
              />
              <span>{stamp.inkColor}</span>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[11px] text-on-surface-variant">Font</dt>
            <dd
              className="truncate font-medium text-on-surface"
              title={`Organisasi: ${stamp.organizationFontFamily}, Nama: ${stamp.nameFontFamily}, Bawah: ${stamp.subtitleFontFamily}`}
            >
              {fontSummary}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-on-surface-variant">Tanggal Dinamis</dt>
            <dd className="font-medium text-on-surface">
              {stamp.allowDynamicText ? 'Diizinkan' : 'Tetap'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {stamp.active ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onRequestToggle(stamp)}
            leftIcon={<Prohibit size={14} weight="bold" />}
          >
            Nonaktifkan
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onRequestToggle(stamp)}
            leftIcon={<CheckCircle size={14} weight="bold" />}
          >
            Aktifkan
          </Button>
        )}

        <Button
          variant="danger"
          size="sm"
          onClick={() => onRequestDelete(stamp)}
          leftIcon={<Trash size={14} weight="bold" />}
        >
          Hapus
        </Button>
      </div>
    </article>
  );
}
