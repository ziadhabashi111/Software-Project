import Link from 'next/link';
import {
  linkClassName,
  pageTitleClassName,
} from '@/components/hotel-bookings/Parts';
import { RoomSelection } from '@/components/hotel-bookings/RoomSelection';
import { EmptyState } from '@/components/ui/EmptyState';
import { ApiRequestError } from '@/lib/api';
import {
  getAvailableRooms,
  getHotelProfile,
} from '@/lib/api/hotel-bookings.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Book your hotel',
  noindex: true,
});

// Dynamic SSR: free rooms and prices change per request, so they are read fresh.
export const dynamic = 'force-dynamic';

type Search = Record<string, string | string[] | undefined>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

function Unavailable({ message }: { message: string }) {
  return (
    <main>
      <h1 className={pageTitleClassName}>Book your hotel</h1>
      <div className="mt-4">
        <EmptyState
          title="This stay cannot be booked"
          message={message}
          action={
            <Link href="/hotels" className={linkClassName}>
              Search hotels
            </Link>
          }
        />
      </div>
    </main>
  );
}

/**
 * /hotels/book?hotelId=<id>&checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD (HTL-16).
 * The hotel and its free rooms are read on the server (both public); the
 * room and guest form runs in the browser and holds the rooms.
 */
export default async function BookHotelPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const hotelId = first(params.hotelId);
  const checkIn = first(params.checkIn);
  const checkOut = first(params.checkOut);
  if (!hotelId) {
    return (
      <Unavailable message="Choose a hotel from the search results first." />
    );
  }
  if (!checkIn || !checkOut || !DATE.test(checkIn) || !DATE.test(checkOut)) {
    return (
      <Unavailable message="Choose your check-in and check-out dates first." />
    );
  }

  let loaded;
  try {
    loaded = await Promise.all([
      getHotelProfile(hotelId),
      getAvailableRooms(hotelId, checkIn, checkOut),
    ]);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return (
        <Unavailable message="This hotel is not available. It may have been removed." />
      );
    }
    if (error instanceof ApiRequestError && error.status === 400) {
      return <Unavailable message={error.message} />;
    }
    throw error;
  }
  const [hotel, available] = loaded;
  if (!hotel.isActive) {
    return (
      <Unavailable
        message={`${hotel.name} is not taking bookings right now.`}
      />
    );
  }

  const returnTo = `/hotels/book?${new URLSearchParams({ hotelId, checkIn, checkOut })}`;

  return (
    <main>
      <h1 className={pageTitleClassName}>Book {hotel.name}</h1>
      <p className="mt-1 text-sm text-ink-muted">
        {hotel.address}, {hotel.city}, {hotel.country}
      </p>
      {available.rooms.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No rooms are free for these dates"
            message="Try other dates or another hotel."
            action={
              <Link href="/hotels" className={linkClassName}>
                Search hotels
              </Link>
            }
          />
        </div>
      ) : (
        <RoomSelection
          hotel={hotel}
          available={available}
          returnTo={returnTo}
        />
      )}
    </main>
  );
}
