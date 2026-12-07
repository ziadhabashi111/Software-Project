import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

/**
 * A responsive table (shell). Scrolls inside its own container on narrow
 * screens, so the page never scrolls sideways. Pass `empty` for the no-rows case.
 */
export function DataTable<T>({
  columns,
  rows,
  keyFor,
  empty,
}: {
  columns: Column<T>[];
  rows: T[];
  keyFor: (row: T) => string;
  empty?: ReactNode;
}) {
  if (rows.length === 0) return <>{empty ?? null}</>;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-surface-muted text-left text-ink-muted">
          <tr>
            {columns.map((c, i) => (
              <th key={i} className={cn('px-3 py-2 font-medium', c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyFor(row)} className="border-t border-border">
              {columns.map((c, i) => (
                <td key={i} className={cn('px-3 py-2', c.className)}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Server-paginated controls (GEN-05). Pages live in the URL via `hrefForPage`
 * so refresh, back and shared links keep the page. Never slice rows on screen.
 */
export function Pagination({
  page,
  total,
  limit,
  hrefForPage,
}: {
  page: number;
  total: number;
  limit: number;
  hrefForPage: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  const prev = page > 1 ? page - 1 : null;
  const next = page < pages ? page + 1 : null;
  const link = 'text-brand-700 hover:underline';
  const muted = 'text-ink-muted';
  return (
    <nav
      className="mt-4 flex items-center justify-between text-sm"
      aria-label="Pagination"
    >
      {prev ? (
        <Link href={hrefForPage(prev)} className={link} rel="prev">
          Previous
        </Link>
      ) : (
        <span className={muted}>Previous</span>
      )}
      <span className={muted}>
        Page {page} of {pages}
      </span>
      {next ? (
        <Link href={hrefForPage(next)} className={link} rel="next">
          Next
        </Link>
      ) : (
        <span className={muted}>Next</span>
      )}
    </nav>
  );
}
