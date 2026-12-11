import Link from 'next/link';
import { Pagination } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Paginated } from '@/lib/types/common';
import type { HotelSummary } from '@/lib/types/hotels';
import { HotelCard } from './HotelCard';
import { searchHref, type HotelSearchValues } from './search-params';

/** One server page of search results (HTL-11, GEN-05). */
export function HotelResults({
  values,
  data,
}: {
  values: HotelSearchValues;
  data: Paginated<HotelSummary>;
}) {
  if (data.total === 0) {
    return (
      <EmptyState
        title="No hotels found"
        message="No hotel has enough free rooms for this search. Try other dates, fewer rooms or a wider price range."
      />
    );
  }
  if (data.items.length === 0) {
    return (
      <EmptyState
        title="There are no hotels on this page"
        action={
          <Link
            href={searchHref(values, 1)}
            className="text-brand-700 hover:underline"
          >
            Back to the first page
          </Link>
        }
      />
    );
  }
  return (
    <>
      <p className="mb-3 text-sm text-ink-muted">
        {data.total} {data.total === 1 ? 'hotel' : 'hotels'} found
      </p>
      <ul className="m-0 list-none space-y-4 p-0">
        {data.items.map((hotel) => (
          <li key={hotel.id}>
            <HotelCard
              hotel={hotel}
              stay={{ checkIn: values.checkIn, checkOut: values.checkOut }}
            />
          </li>
        ))}
      </ul>
      <Pagination
        page={data.page}
        total={data.total}
        limit={data.limit}
        hrefForPage={(page) => searchHref(values, page)}
      />
    </>
  );
}
