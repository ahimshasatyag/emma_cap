import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Check, FunnelSimple, MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { AUDIT_ACTION_LIST, AUDIT_ACTION_META } from '../types/auditActionMeta';
import type { AuditAction, AuditFilterParams } from '../types/audit.types';

export interface AuditFilterBarProps {
  filters: AuditFilterParams;
  onChange: (next: AuditFilterParams) => void;
  onReset: () => void;
  embedded?: boolean;
}

interface FloatingMenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function AuditFilterBar({
  filters,
  onChange,
  onReset,
  embedded = false,
}: AuditFilterBarProps) {
  const actionTriggerId = useId();
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<FloatingMenuPosition | null>(null);

  const hasActiveFilter =
    filters.search.trim().length > 0 ||
    filters.action !== 'ALL' ||
    filters.dateFrom.length > 0 ||
    filters.dateTo.length > 0;

  const computeMenuPosition = useCallback((): FloatingMenuPosition | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const viewportMargin = 12;
    const gap = 8;
    const width = Math.min(
      Math.max(rect.width, 290),
      window.innerWidth - viewportMargin * 2,
    );
    const left = Math.max(
      viewportMargin,
      Math.min(rect.left, window.innerWidth - width - viewportMargin),
    );
    const spaceBelow = window.innerHeight - rect.bottom - viewportMargin - gap;
    const navbarClearance = 76;
    const spaceAbove = rect.top - navbarClearance - gap;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(160, Math.min(340, availableSpace));

    return {
      top: openUpward ? rect.top - gap : rect.bottom + gap,
      left,
      width,
      maxHeight,
      openUpward,
    };
  }, []);

  useEffect(() => {
    if (!actionMenuOpen) return;

    const syncPosition = () => {
      const next = computeMenuPosition();
      if (next) setMenuPos(next);
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideTrigger = dropdownRef.current?.contains(target) ?? false;
      const insideMenu = menuRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insideMenu) {
        setActionMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActionMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
    };
  }, [actionMenuOpen, computeMenuPosition]);

  const activeMeta = filters.action === 'ALL' ? null : AUDIT_ACTION_META[filters.action];

  const handleToggleMenu = () => {
    if (actionMenuOpen) {
      setActionMenuOpen(false);
      return;
    }
    const next = computeMenuPosition();
    setMenuPos(next);
    setActionMenuOpen(true);
  };

  const handleSelectAction = (nextAction: AuditAction | 'ALL') => {
    onChange({ ...filters, action: nextAction });
    setActionMenuOpen(false);
  };

  const floatingMenu =
    actionMenuOpen && menuPos
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label="Pilih jenis aksi audit"
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
              maxHeight: `${menuPos.maxHeight}px`,
              transform: menuPos.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="z-[15] overflow-y-auto rounded-2xl border border-border bg-surface p-1.5 shadow-xl space-y-1"
          >
            <button
              type="button"
              role="option"
              aria-selected={filters.action === 'ALL'}
              onClick={() => handleSelectAction('ALL')}
              className={cn(
                'w-full rounded-xl px-3 py-2.5 text-left flex items-center gap-3 transition-colors',
                filters.action === 'ALL'
                  ? 'bg-elevation-2 text-on-surface'
                  : 'hover:bg-elevation-1 text-on-surface',
              )}
            >
              <span className="shrink-0 text-on-surface-variant" aria-hidden="true">
                <FunnelSimple size={16} weight="regular" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-on-surface">Semua Aktivitas</p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  Tampilkan seluruh catatan audit log
                </p>
              </div>
              {filters.action === 'ALL' && (
                <Check size={15} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />
              )}
            </button>

            {AUDIT_ACTION_LIST.map((option) => {
              const selected = filters.action === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleSelectAction(option.value)}
                  className={cn(
                    'w-full rounded-xl px-3 py-2.5 text-left flex items-center gap-3 transition-colors',
                    selected
                      ? 'bg-elevation-2 text-on-surface'
                      : 'hover:bg-elevation-1 text-on-surface',
                  )}
                >
                  <span
                    className={cn('shrink-0 flex items-center', option.iconClassName)}
                    aria-hidden="true"
                  >
                    {option.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-on-surface">{option.label}</p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {option.description}
                    </p>
                  </div>
                  {selected && (
                    <Check size={15} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  const content = (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_230px_160px_160px_auto] gap-3 items-end">
      <Input
        label="Cari Akun, Target, atau Ringkasan"
        value={filters.search}
        onChange={(event) => onChange({ ...filters, search: event.target.value })}
        placeholder="Contoh: DOC-2026, owner@organisasi.local"
        leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
      />

      {/* Action Option melayang via portal agar tidak terpotong overflow container */}
      <div ref={dropdownRef} className="relative flex flex-col gap-1.5">
        <label htmlFor={actionTriggerId} className="text-sm font-medium text-on-surface">
          Jenis Aksi
        </label>

        <button
          ref={triggerRef}
          id={actionTriggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={actionMenuOpen}
          onClick={handleToggleMenu}
          className={cn(
            'min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-left text-sm text-on-surface',
            'flex items-center justify-between gap-2 transition-colors duration-150',
            actionMenuOpen
              ? 'border-primary ring-2 ring-primary/25'
              : 'border-border hover:border-outline',
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                'shrink-0 flex items-center',
                activeMeta ? activeMeta.iconClassName : 'text-on-surface-variant',
              )}
              aria-hidden="true"
            >
              {activeMeta ? activeMeta.icon : <FunnelSimple size={16} weight="regular" />}
            </span>
            <span className="truncate font-medium">
              {activeMeta ? activeMeta.label : 'Semua Aktivitas'}
            </span>
          </span>
          <CaretDown
            size={15}
            weight="bold"
            aria-hidden="true"
            className={cn(
              'shrink-0 text-on-surface-variant transition-transform duration-150',
              actionMenuOpen && 'rotate-180',
            )}
          />
        </button>

        {floatingMenu}
      </div>

      <Input
        label="Dari Tanggal"
        type="date"
        value={filters.dateFrom}
        onChange={(event) => onChange({ ...filters, dateFrom: event.target.value })}
      />

      <Input
        label="Sampai Tanggal"
        type="date"
        value={filters.dateTo}
        onChange={(event) => onChange({ ...filters, dateTo: event.target.value })}
      />

      {hasActiveFilter && (
        <Button variant="secondary" onClick={onReset}>
          Reset
        </Button>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return <Card padding="sm">{content}</Card>;
}
