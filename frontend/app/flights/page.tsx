import { FlightResults } from '@/components/flights/FlightResults';
import { FlightSearchForm } from '@/components/flights/FlightSearchForm';
import { parseSearch } from '@/components/flights/search-params';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/DataTable';
import { ApiRequestError } from '@/lib/api';
import { buildSearchQuery } from '@/lib/api/flights';
import { getAirports, searchFlights } from '@/lib/api/flights.server';
import { pageMetadata } from '@/lib/seo';
import type { FlightSearchResult } from '@/lib/types/flights';

export const metadata = pageMetadata({
  title: 'Search flights',
  description: 'Search one-way and round-trip flights and compare prices.',
  path: '/flights',
});

// Dynamic SSR: seats and prices change on every request, so a search is never
// cached. The search state lives in the URL, so refresh and shared links work.
export const dynamic = 'force-dynamic';

type Search = Record<string, string | string[] | undefined>;

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { filters, params } = parseSearch(await searchParams);
  const airports = await getAirports();

  let result: FlightSearchResult | null = null;
  const errors: Record<string, string> = {};
  if (params) {
    try {
      result = await searchFlights(params);
    } catch (error) {
      // A rejected search (for example min price above max) is shown on its
      // field. Anything else goes to error.tsx, which offers a retry.
      if (!(error instanceof ApiRequestError) || error.status !== 400) throw error;
      for (const item of error.fieldErrors) errors[item.field] = item.messages[0];
      if (error.fieldErrors.length === 0) errors.from = error.message;
    }
  }

  const total = result
    ? Math.max(result.outbound.total, result.return?.total ?? 0)
    : 0;

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink">Search flights</h1>
      {/* The key makes the form start again from the URL after each search. */}
      <FlightSearchForm
        key={JSON.stringify(filters)}
        initial={filters}
        airports={airports}
        errors={errors}
      />
      {!params && (
        <EmptyState
          title="Where do you want to fly?"
          message="Choose the airports and a date to see flights and prices."
        />
      )}
      {params && result && (
        <>
          <FlightResults
            result={result}
            passengers={{
              adults: params.adults,
              children: params.children,
              infants: params.infants,
            }}
          />
          <Pagination
            page={params.page}
            total={total}
            limit={result.outbound.limit}
            hrefForPage={(page) =>
              `/flights?${buildSearchQuery({ ...params, page })}`
            }
          />
        </>
      )}
    </main>
  );
}
