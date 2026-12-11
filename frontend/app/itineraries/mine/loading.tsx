import { Loading } from '@/components/ui/Loading';

export default function ItinerariesLoading() {
  return (
    <main className="mx-auto max-w-3xl">
      <Loading label="Loading itineraries…" />
    </main>
  );
}
