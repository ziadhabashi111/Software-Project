'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { Loading } from '@/components/ui/Loading';
import { searchItineraryHotels } from '@/lib/api/hotels';
import { formatDate } from '@/lib/format';
import type { ItineraryHotelSearch } from '@/lib/types/hotels';
import { fieldMessages } from './field-errors';
import { HotelCard } from './HotelCard';
import { cityName } from './place';

type Outcome =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: ItineraryHotelSearch };

/**
 * ITN-25: hotels for one city group of the traveller's itinerary. `group` is
 * the group's number, counted from 1 in itinerary order, because the same city
 * can be visited twice. The backend takes the dates from the group: check-in on
 * its first day, check-out the day after its last. Habashi mounts it in the
 * itinerary editor. Client component: a form whose results change every search.
 */
export function HotelSuggestions({
  itineraryId,
  group,
}: {
  itineraryId: string;
  group: number;
}) {
  const [guests, setGuests] = useState('2');
  const [rooms, setRooms] = useState('1');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<Outcome>({ status: 'idle' });
  const [page, setPage] = useState(1);

  async function run(nextPage: number) {
    setErrors({});
    setPage(nextPage);
    setOutcome({ status: 'loading' });
    try {
      const result = await searchItineraryHotels(itineraryId, {
        group,
        guests,
        rooms,
        page: nextPage,
      });
      setOutcome({ status: 'ready', result });
    } catch (error) {
      const { guests: forGuests, rooms: forRooms, ...rest } =
        fieldMessages(error);
      setErrors({
        ...(forGuests ? { guests: forGuests } : {}),
        ...(forRooms ? { rooms: forRooms } : {}),
      });
      // Anything else (past dates, no days yet) has no input here to sit next to.
      const other =
        Object.values(rest)[0] ??
        (forGuests || forRooms
          ? undefined
          : error instanceof Error
            ? error.message
            : 'Please try again.');
      setOutcome(
        other ? { status: 'error', message: other } : { status: 'idle' },
      );
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(1);
  }

  const id = `hotels-${itineraryId}-${group}`;
  const result = outcome.status === 'ready' ? outcome.result : null;
  const pages = result
    ? Math.max(1, Math.ceil(result.hotels.total / result.hotels.limit))
    : 1;

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <h3 id={`${id}-title`} className="text-lg font-semibold text-ink">
        Find a hotel for this stop
      </h3>
      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-lg border border-border bg-surface p-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Guests"
            htmlFor={`${id}-guests`}
            error={errors.guests}
          >
            <input
              id={`${id}-guests`}
              type="number"
              min={1}
              max={30}
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className={fieldInputClassName}
            />
          </FormField>
          <FormField label="Rooms" htmlFor={`${id}-rooms`} error={errors.rooms}>
            <input
              id={`${id}-rooms`}
              type="number"
              min={1}
              max={10}
              value={rooms}
              onChange={(event) => setRooms(event.target.value)}
              className={fieldInputClassName}
            />
          </FormField>
        </div>
        <div className="flex justify-end">
          <Button type="submit" busy={outcome.status === 'loading'}>
            Find hotels
          </Button>
        </div>
      </form>

      {outcome.status === 'loading' && <Loading label="Looking for hotels…" />}
      {outcome.status === 'error' && (
        <ErrorState
          title="We could not search for hotels"
          message={outcome.message}
          onRetry={() => void run(page)}
        />
      )}
      {result && (
        <>
          <p className="text-sm text-ink-muted">
            {cityName(result.group.city)},{' '}
            {formatDate(result.search.checkIn)} to{' '}
            {formatDate(result.search.checkOut)}
          </p>
          {result.hotels.items.length === 0 ? (
            <EmptyState
              title="No hotels found for these dates"
              message="Try fewer guests or rooms."
            />
          ) : (
            <ul className="m-0 list-none space-y-4 p-0">
              {result.hotels.items.map((hotel) => (
                <li key={hotel.id}>
                  <HotelCard
                    hotel={hotel}
                    stay={{
                      checkIn: result.search.checkIn,
                      checkOut: result.search.checkOut,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav
              aria-label="Hotel pages"
              className="flex items-center justify-between text-sm"
            >
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => void run(page - 1)}
              >
                Previous
              </Button>
              <span className="text-ink-muted">
                Page {page} of {pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= pages}
                onClick={() => void run(page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
