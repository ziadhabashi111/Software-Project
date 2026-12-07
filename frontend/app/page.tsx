import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function Home() {
  return (
    <main>
      <h1 className="text-2xl font-semibold text-ink">
        Travel Planning and Booking Platform
      </h1>
      <p className="mt-2 text-ink-muted">
        Search and book flights and hotels, write reviews and blog posts, and
        plan multi-city itineraries.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/flights">
          <Button>Search flights</Button>
        </Link>
        <Link href="/hotels">
          <Button variant="secondary">Search hotels</Button>
        </Link>
        <Link href="/itineraries">
          <Button variant="ghost">Browse itineraries</Button>
        </Link>
      </div>
    </main>
  );
}
