import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';

export default function FlightNotFound() {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Flight not found</h1>
      <EmptyState
        title="We could not find this flight"
        message="It may have been removed, or its airline is no longer available."
        action={
          <Link href="/flights" className="text-brand-700 hover:underline">
            Search flights
          </Link>
        }
      />
    </main>
  );
}
