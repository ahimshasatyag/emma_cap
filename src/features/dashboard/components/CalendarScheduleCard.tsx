import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { StampedDocumentRecord } from '@/features/documents/types/document.types';

const WEEKDAYS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'] as const;

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoToLocalDateKey(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return toLocalDateKey(parsed);
}

function formatTimeDot(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '--.--';
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${hh}.${mm}`;
}

function formatMonthYear(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1));
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

function buildCalendarGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstDayOfMonth.getDay(); // 0 = Minggu
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const d = new Date(year, monthIndex - 1, day);
    cells.push({
      dateKey: toLocalDateKey(d),
      dayNumber: day,
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      dateKey: toLocalDateKey(d),
      dayNumber: day,
      inCurrentMonth: true,
    });
  }

  let nextDay = 1;
  while (cells.length < 42) {
    const d = new Date(year, monthIndex + 1, nextDay);
    cells.push({
      dateKey: toLocalDateKey(d),
      dayNumber: nextDay,
      inCurrentMonth: false,
    });
    nextDay++;
  }

  return cells;
}

export interface CalendarScheduleCardProps {
  documents: StampedDocumentRecord[];
}

export function CalendarScheduleCard({ documents }: CalendarScheduleCardProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const cells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const docsByDate = useMemo(() => {
    const map = new Map<string, StampedDocumentRecord[]>();
    for (const doc of documents) {
      const key = isoToLocalDateKey(doc.createdAt);
      const list = map.get(key) ?? [];
      list.push(doc);
      map.set(key, list);
    }
    return map;
  }, [documents]);

  const selectedDocuments = useMemo(
    () => (docsByDate.get(selectedDateKey) ?? []).slice(0, 4),
    [docsByDate, selectedDateKey],
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(todayKey);
  };

  const isViewingToday = selectedDateKey === todayKey;

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="p-5 space-y-4">
        {/* Judul Kalender */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-on-surface">Kalender</h2>
          {!isViewingToday && (
            <button
              type="button"
              onClick={handleJumpToday}
              className="text-xs font-medium text-primary hover:text-secondary underline underline-offset-4"
            >
              Hari Ini
            </button>
          )}
        </div>

        {/* Navigasi Bulan */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Bulan sebelumnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface transition-colors"
          >
            <CaretLeft size={16} weight="bold" aria-hidden="true" />
          </button>

          <p className="text-sm font-semibold text-on-surface capitalize">
            {formatMonthYear(viewYear, viewMonth)}
          </p>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Bulan berikutnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface transition-colors"
          >
            <CaretRight size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>

        {/* Header Hari */}
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="py-1 text-[11px] font-semibold tracking-wide text-on-surface-variant"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Grid Tanggal 6 x 7 */}
        <div role="grid" aria-label="Kalender bulanan" className="grid grid-cols-7 gap-y-1.5">
          {cells.map((cell) => {
            const isSelected = cell.dateKey === selectedDateKey;
            const isToday = cell.dateKey === todayKey;
            const dayDocs = docsByDate.get(cell.dateKey) ?? [];
            const hasRevoked = dayDocs.some((d) => d.status === 'REVOKED');
            const hasPending = dayDocs.some((d) => d.status === 'PENDING');
            const hasValid = dayDocs.some((d) => d.status === 'VALID');

            return (
              <div key={cell.dateKey} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(cell.dateKey);
                    if (!cell.inCurrentMonth) {
                      const [y, m] = cell.dateKey.split('-').map(Number);
                      if (y && m) {
                        setViewYear(y);
                        setViewMonth(m - 1);
                      }
                    }
                  }}
                  aria-label={`Tanggal ${formatShortDate(cell.dateKey)}${
                    dayDocs.length > 0 ? `, ${dayDocs.length} dokumen` : ''
                  }`}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors duration-150',
                    isSelected
                      ? 'bg-primary text-on-primary shadow-xs dark:bg-white dark:text-[#18181b]'
                      : cell.inCurrentMonth
                        ? cn(
                            'text-on-surface hover:bg-elevation-2',
                            isToday && 'ring-1 ring-primary text-primary',
                          )
                        : 'text-on-surface-variant/40 hover:bg-elevation-2/60',
                  )}
                >
                  {cell.dayNumber}
                </button>

                {/* Titik penanda dokumen nyata pada tanggal tersebut */}
                <span className="mt-0.5 flex h-1.5 items-center justify-center gap-0.5" aria-hidden="true">
                  {hasValid && <span className="h-1.5 w-1.5 rounded-full bg-info" />}
                  {hasPending && <span className="h-1.5 w-1.5 rounded-full bg-warning" />}
                  {hasRevoked && <span className="h-1.5 w-1.5 rounded-full bg-danger" />}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Seksi Jadwal / Dokumen Tanggal Terpilih (menyerupai Today's Schedule pada referensi) */}
      <div className="border-t border-border p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-on-surface">
            {isViewingToday ? 'Aktivitas Hari Ini' : `Aktivitas ${formatShortDate(selectedDateKey)}`}
          </h3>
          <Link
            to="/documents"
            className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors"
          >
            Lihat Semua
          </Link>
        </div>

        {selectedDocuments.length === 0 ? (
          <div className="rounded-xl border border-border/80 bg-elevation-1/50 px-4 py-4 text-center space-y-1.5">
            <p className="text-xs font-medium text-on-surface">
              Belum ada dokumen diterbitkan pada tanggal ini
            </p>
            <p className="text-[11px] text-on-surface-variant">
              Dokumen yang difinalisasi akan muncul otomatis beserta jam dan statusnya.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {selectedDocuments.map((doc) => (
              <li key={doc.id}>
                <Link
                  to={`/documents/verify/${doc.verifyToken}`}
                  className="flex items-stretch overflow-hidden rounded-xl border border-border bg-elevation-1/40 hover:border-outline-variant hover:bg-elevation-1 transition-colors"
                >
                  <div className="w-[74px] shrink-0 bg-primary-container/50 dark:bg-primary-container/55 px-2.5 py-2.5 flex flex-col justify-center">
                    <span className="font-mono text-xs font-semibold text-on-primary-container tabular-nums">
                      {formatTimeDot(doc.createdAt)}
                    </span>
                    <span className="mt-0.5 truncate font-mono text-[10px] text-on-primary-container/80">
                      {doc.pageCount} hal.
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 px-3 py-2.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-on-surface">
                        {doc.documentNumber} - {doc.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-on-surface-variant">
                        {doc.createdByName} | {doc.stampNames[0] ?? 'Cap Resmi'}
                      </p>
                    </div>
                    <StatusBadge status={doc.status} className="shrink-0" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
