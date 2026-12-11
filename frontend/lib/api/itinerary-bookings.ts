import { api } from '@/lib/api';
import type { Paginated } from '@/lib/types/common';
import type {
  BookingOption,
  LinkBookingRequest,
  LinkedBookingView,
} from '@/lib/types/itinerary-bookings';

/** Browser calls for bookings linked to an itinerary's days (ITN-27). */

export function listLinkedBookings(
  itineraryId: string,
): Promise<LinkedBookingView[]> {
  return api<LinkedBookingView[]>(`/itineraries/${itineraryId}/bookings`);
}

export function linkBooking(
  itineraryId: string,
  body: LinkBookingRequest,
): Promise<LinkedBookingView> {
  return api<LinkedBookingView>(`/itineraries/${itineraryId}/bookings`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function unlinkBooking(
  itineraryId: string,
  linkId: string,
): Promise<void> {
  return api<void>(`/itineraries/${itineraryId}/bookings/${linkId}`, {
    method: 'DELETE',
  });
}

// --- the attach picker: the user's own confirmed/completed bookings ---
// The 'upcoming' group holds confirmed future bookings and 'past' holds
// completed ones; both are linkable. Page 1 of each is plenty for the picker.

interface FlightPick {
  id: string;
  reference: string | null;
  statusLabel: string;
}

interface HotelPick {
  id: string;
  reference: string | null;
  hotel: { name: string };
}

async function flightOptions(): Promise<BookingOption[]> {
  const groups = ['upcoming', 'past'] as const;
  const pages = await Promise.all(
    groups.map((group) =>
      api<Paginated<FlightPick>>(`/flight-bookings?group=${group}&page=1`).catch(
        () => ({ items: [], total: 0, page: 1, limit: 10 }) as Paginated<FlightPick>,
      ),
    ),
  );
  return pages.flatMap((p) =>
    p.items.map((b) => ({
      id: b.id,
      type: 'flight' as const,
      label: `${b.reference ?? 'Flight booking'} — ${b.statusLabel}`,
    })),
  );
}

async function hotelOptions(): Promise<BookingOption[]> {
  const groups = ['upcoming', 'past'] as const;
  const pages = await Promise.all(
    groups.map((group) =>
      api<Paginated<HotelPick>>(`/hotel-bookings?group=${group}&page=1`).catch(
        () => ({ items: [], total: 0, page: 1, limit: 10 }) as Paginated<HotelPick>,
      ),
    ),
  );
  return pages.flatMap((p) =>
    p.items.map((b) => ({
      id: b.id,
      type: 'hotel' as const,
      label: b.reference ? `${b.hotel.name} — ${b.reference}` : b.hotel.name,
    })),
  );
}

/** The user's linkable flight and hotel bookings, for the attach picker. */
export async function listLinkableBookings(): Promise<BookingOption[]> {
  const [flights, hotels] = await Promise.all([flightOptions(), hotelOptions()]);
  return [...flights, ...hotels];
}
