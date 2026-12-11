import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import type { AnalyticsFilters as Filters } from '@/lib/types/analytics';

/**
 * BON-01: choose the period. A plain GET form, so the dates live in the URL
 * (refresh, back and shared links keep them) and the server does the work.
 */
export function AnalyticsFilters({ filters }: { filters: Filters }) {
  return (
    <form
      method="get"
      action="/admin/analytics"
      className="mb-4 flex flex-wrap items-end gap-3"
    >
      <label className="flex flex-col text-sm font-medium text-ink">
        From
        <input
          type="date"
          name="from"
          defaultValue={filters.from ?? ''}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        To
        <input
          type="date"
          name="to"
          defaultValue={filters.to ?? ''}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <Button type="submit">Apply</Button>
      <Link
        href="/admin/analytics"
        className="pb-2 text-sm text-brand-700 hover:underline"
      >
        Clear
      </Link>
    </form>
  );
}