import type { Metadata } from 'next';
import { BookingsList } from '@/components/flight-bookings/BookingsList';
import type { BookingGroup } from '@/lib/types/flight-bookings';

export const metadata: Metadata = {
  title: 'My flight bookings',
  robots: { index: false },
};

const GROUPS: BookingGroup[] = ['upcoming', 'past', 'cancelled'];

/**
 * /flights/bookings?group=upcoming|past|cancelled&page=1 (FLT-25).
 * Dynamic: the group and page come from the URL so refresh, back and shared
 * links work. The list itself loads in the browser until the shell's server
 * API helper can forward the auth cookies.
 */
export default async function MyFlightBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const group =
    GROUPS.find((g) => g === first(params.group)) ?? ('upcoming' as const);
  const parsed = Number(first(params.page));
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  return (
    <main>
      <h1>My flight bookings</h1>
      <BookingsList group={group} page={page} />
    </main>
  );
}
