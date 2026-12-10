import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';
import { roleLabel } from '@/lib/format';
import type { AccountFilters as Filters } from '@/lib/types/admin';
import type { Role, UserStatus } from '@/lib/types/common';

const ROLES: Role[] = ['user', 'airline_moderator', 'hotel_moderator', 'admin'];
const STATUSES: { value: UserStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'deactivated', label: 'Deactivated' },
];

/**
 * ACC-14: search and filter the account list. A plain GET form, so the filters
 * live in the URL (refresh, back and shared links keep them) and the server
 * does the filtering. Changing a filter starts again at page 1.
 */
export function AccountFilters({ filters }: { filters: Omit<Filters, 'page'> }) {
  return (
    <form
      method="get"
      action="/admin/accounts"
      className="mb-4 flex flex-wrap items-end gap-3"
    >
      <label className="flex w-full min-w-0 flex-col text-sm font-medium text-ink sm:w-auto sm:flex-1">
        Search name or email
        <input
          type="search"
          name="search"
          defaultValue={filters.search ?? ''}
          maxLength={100}
          className={`${fieldInputClassName} mt-1`}
        />
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        Role
        <select
          name="role"
          defaultValue={filters.role ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">All roles</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {roleLabel(role)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm font-medium text-ink">
        Status
        <select
          name="status"
          defaultValue={filters.status ?? ''}
          className={`${fieldInputClassName} mt-1`}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit">Apply</Button>
      <Link
        href="/admin/accounts"
        className="pb-2 text-sm text-brand-700 hover:underline"
      >
        Clear
      </Link>
    </form>
  );
}
