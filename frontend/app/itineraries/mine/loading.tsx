import { Loading } from '@/components/ui/Loading';

export default function ItinerariesLoading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Loading label="Loading itineraries…" />
    </main>
  );
}
