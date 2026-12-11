import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';

export default function HotelNotFound() {
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Hotel not found</h1>
      <EmptyState
        title="This hotel is not available"
        message="It may have been removed, or the address is wrong."
        action={
          <Link href="/hotels" className="text-brand-700 hover:underline">
            Search hotels
          </Link>
        }
      />
    </main>
  );
}
