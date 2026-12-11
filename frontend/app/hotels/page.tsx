import { fieldMessages } from '@/components/hotels/field-errors';
import { HotelResults } from '@/components/hotels/HotelResults';
import { HotelSearchForm } from '@/components/hotels/HotelSearchForm';
import {
  apiQuery,
  hasSearched,
  missingFields,
  readSearch,
  type PageSearch,
} from '@/components/hotels/search-params';
import { EmptyState } from '@/components/ui/EmptyState';
import { listCities, listCountries, searchHotels } from '@/lib/api/hotels.server';
import { pageMetadata } from '@/lib/seo';
import type { Paginated } from '@/lib/types/common';
import type { HotelSummary } from '@/lib/types/hotels';

export const metadata = pageMetadata({
  title: 'Hotels',
  description: 'Search hotels by city or country, dates, guests and price.',
  path: '/hotels',
});

/**
 * /hotels?city=&country=&checkIn=&checkOut=&guests=&rooms=&... (HTL-11, HTL-12).
 * Dynamic SSR: free rooms and prices change with every booking, so each search
 * is read fresh. The whole search lives in the URL.
 */
export default async function HotelsPage({
  searchParams,
}: {
  searchParams: Promise<PageSearch>;
}) {
  const values = readSearch(await searchParams);
  const [cities, countries] = await Promise.all([listCities(), listCountries()]);

  const searched = hasSearched(values);
  let errors = searched ? missingFields(values) : {};
  let data: Paginated<HotelSummary> | null = null;
  if (searched && Object.keys(errors).length === 0) {
    try {
      data = await searchHotels(apiQuery(values));
    } catch (error) {
      errors = fieldMessages(error);
      if (Object.keys(errors).length === 0) throw error;
    }
  }

  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Find a hotel</h1>
      <HotelSearchForm
        values={values}
        cities={cities}
        countries={countries}
        errors={errors}
      />
      <section aria-label="Search results" className="mt-6">
        {data ? (
          <HotelResults values={values} data={data} />
        ) : (
          <EmptyState
            title={searched ? 'Check your search' : 'Where are you going?'}
            message={
              searched
                ? 'Correct the marked fields and search again.'
                : 'Choose a destination and dates to see the hotels with free rooms.'
            }
          />
        )}
      </section>
    </main>
  );
}
