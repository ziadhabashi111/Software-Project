import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FavouriteButton } from '@/components/favourites/FavouriteButton';
import { HotelReviewsList } from '@/components/hotel-bookings/HotelReviewsList';
import { fieldMessages } from '@/components/hotels/field-errors';
import { FreeRooms } from '@/components/hotels/FreeRooms';
import { HotelProfileView } from '@/components/hotels/HotelProfileView';
import { placeLabel } from '@/components/hotels/place';
import {
  firstValue,
  pageNumber,
  type PageSearch,
} from '@/components/hotels/search-params';
import { ApiRequestError } from '@/lib/api';
import {
  getAvailableRooms,
  getHotelReviews,
} from '@/lib/api/hotel-bookings.server';
import { getHotelDetails } from '@/lib/api/hotels.server';
import { getCurrentUser } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';
import type { AvailableRooms } from '@/lib/types/hotel-bookings';
import type { HotelDetails } from '@/lib/types/hotels';

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<PageSearch>;
}

/** The hotel, or the not-found page when it is unknown or deactivated. */
async function readHotel(id: string): Promise<HotelDetails> {
  try {
    return await getHotelDetails(id);
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      (error.status === 404 || error.status === 400)
    ) {
      notFound();
    }
    throw error;
  }
}

/** Free rooms for the dates, or the messages to show next to the date fields. */
async function readRooms(
  hotelId: string,
  checkIn: string,
  checkOut: string,
): Promise<{
  available: AvailableRooms | null;
  errors: Record<string, string>;
}> {
  if (!checkIn && !checkOut) return { available: null, errors: {} };
  if (!checkIn) {
    return { available: null, errors: { checkIn: 'Choose a check-in date.' } };
  }
  if (!checkOut) {
    return { available: null, errors: { checkOut: 'Choose a check-out date.' } };
  }
  try {
    return {
      available: await getAvailableRooms(hotelId, checkIn, checkOut),
      errors: {},
    };
  } catch (error) {
    const errors = fieldMessages(error);
    if (Object.keys(errors).length === 0) throw error;
    return { available: null, errors };
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const hotel = await readHotel(id);
  return pageMetadata({
    title: hotel.name,
    description:
      hotel.description?.slice(0, 160) ??
      `${hotel.starClass}-star hotel in ${placeLabel(hotel)}`,
    path: `/hotels/${id}`,
  });
}

/**
 * /hotels/[id]?checkIn=&checkOut=&reviews= (HTL-02, HTL-15, HTL-24).
 * Dynamic SSR: the free rooms and prices depend on the dates and change with
 * every booking, and the viewer's own review is marked.
 */
export default async function HotelPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const checkIn = firstValue(query.checkIn);
  const checkOut = firstValue(query.checkOut);

  const hotel = await readHotel(id);
  const [rooms, reviews, viewer] = await Promise.all([
    readRooms(id, checkIn, checkOut),
    getHotelReviews(id, pageNumber(query.reviews)),
    getCurrentUser(),
  ]);

  const reviewsHref = (page: number) => {
    const next = new URLSearchParams();
    if (checkIn) next.set('checkIn', checkIn);
    if (checkOut) next.set('checkOut', checkOut);
    if (page > 1) next.set('reviews', String(page));
    return `/hotels/${id}?${next}#reviews-title`;
  };

  return (
    <main className="space-y-8">
      <HotelProfileView hotel={hotel} />
      {hotel.isActive && <FavouriteButton type="hotel" id={id} />}
      <FreeRooms
        hotelId={id}
        checkIn={checkIn}
        checkOut={checkOut}
        available={rooms.available}
        errors={rooms.errors}
        canBook={hotel.isActive && (viewer === null || viewer.role === 'user')}
      />
      <HotelReviewsList
        hotelName={hotel.name}
        data={reviews}
        viewerId={viewer?.id ?? null}
        hrefForPage={reviewsHref}
      />
    </main>
  );
}
