import { useMemo, useState, type ReactNode } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (row: T) => ReactNode;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  caption?: string;
  embedded?: boolean;
  pageSize?: number;
  className?: string;
}

function buildPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);

  return pages;
}

export function Table<T>({
  columns,
  rows,
  getRowKey,
  caption,
  embedded = false,
  pageSize,
  className,
}: TableProps<T>) {
  const [page, setPage] = useState(1);

  const isPaginated = typeof pageSize === 'number' && pageSize > 0;
  const totalItems = rows.length;
  const totalPages = isPaginated ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (!isPaginated) return rows;
    const startIndex = (currentPage - 1) * pageSize;
    return rows.slice(startIndex, startIndex + pageSize);
  }, [rows, isPaginated, currentPage, pageSize]);

  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * (pageSize ?? totalItems) + 1;
  const rangeEnd = isPaginated ? Math.min(currentPage * pageSize, totalItems) : totalItems;
  const pageNumbers = useMemo(
    () => buildPageNumbers(currentPage, totalPages),
    [currentPage, totalPages],
  );

  return (
    <div
      className={cn(
        'w-full',
        !embedded && 'rounded-xl border border-border bg-surface overflow-hidden',
        className,
      )}
    >
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-border bg-elevation-1">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap',
                    col.align === 'center' && 'text-center',
                    col.align === 'right' && 'text-right',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {visibleRows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="transition-colors duration-150 hover:bg-elevation-1"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3.5 align-middle text-on-surface',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      col.className,
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isPaginated && totalItems > 0 && (
        <nav
          aria-label="Navigasi halaman tabel"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border/70 px-4 py-3 sm:px-5 bg-surface"
        >
          <p className="text-xs text-on-surface-variant tabular-nums">
            Menampilkan <span className="font-medium text-on-surface">{rangeStart}-{rangeEnd}</span>{' '}
            dari <span className="font-medium text-on-surface">{totalItems}</span> data ({pageSize} per halaman)
          </p>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              aria-label="Halaman sebelumnya"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-on-surface hover:bg-elevation-2 disabled:opacity-45 transition-colors"
            >
              <CaretLeft size={14} weight="bold" aria-hidden="true" />
              <span>Sebelumnya</span>
            </button>

            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  aria-hidden="true"
                  className="px-1.5 text-xs text-on-surface-variant"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPage(item)}
                  aria-label={`Halaman ${item}`}
                  aria-current={item === currentPage ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors',
                    item === currentPage
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border bg-surface text-on-surface hover:bg-elevation-2',
                  )}
                >
                  {item}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              aria-label="Halaman berikutnya"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-on-surface hover:bg-elevation-2 disabled:opacity-45 transition-colors"
            >
              <span>Berikutnya</span>
              <CaretRight size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
