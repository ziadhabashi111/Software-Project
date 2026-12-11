import { BoardingPass } from '@/components/home/BoardingPass';
import { TripObjects } from '@/components/home/TripObjects';

/**
 * The home page. Static: nothing on it depends on the visitor, so it is built
 * once and served at once. The flight search is a client component inside it
 * that loads the airport list in the browser.
 */
export default function Home() {
  return (
    <main>
      <BoardingPass>
        <h1 className="max-w-2xl font-display text-3xl font-bold sm:text-5xl">
          Fill in the ticket and we’ll find the flight
        </h1>
      </BoardingPass>
      <TripObjects />
    </main>
  );
}
