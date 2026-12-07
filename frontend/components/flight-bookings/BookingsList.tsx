'use client';

import Link from 'next/link';
import { listMyFlightBookings } from '@/lib/api/flight-bookings';
import type { BookingGroup, FlightBooking } from '@/lib/types/flight-bookings';
import { TableScroll } from './BookingParts';
import { LoadProblem } from './LoadProblem';
import { useLoad } from './useLoad';

const GROUPS: { key: BookingGroup; label: string; empty: string }[] = [
  {
    key: 'upcoming',
    label: 'Upcoming',
    empty: 'You have no upcoming flights.',
  },
  { key: 'past', label: 'Past', empty: 'You have no past flights yet.' },
  {
    key: 'cancelled',
    label: 'Cancelled',
    empty: 'You have no cancelled bookings.',
  },
];

const href = (group: BookingGroup, page = 1) =>
  `/flights/bookings?group=${group}${page > 1 ? `&page=${page}` : ''}`;

function passengerSummary(booking: FlightBooking): string {
  const count = booking.passengers.length;
  return `${count} passenger${count === 1 ? '' : 's'}`;
}

/** FLT-25: my flight bookings, one group at a time, 10 per page. */
export function BookingsList({
  group,
  page,
}: {
  group: BookingGroup;
  page: number;
}) {
  const { result, reload } = useLoad(`${group}:${page}`, () =>
    listMyFlightBookings(group, page),
  );
  const current = GROUPS.find((g) => g.key === group) ?? GROUPS[0];

  return (
    <>
      <nav aria-label="Booking groups">
        <ul>
          {GROUPS.map((g) => (
            <li key={g.key}>
              <Link
                href={href(g.key)}
                aria-current={g.key === group ? 'page' : undefined}
              >
                {g.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {result.state === 'loading' && (
        <p aria-busy="true">Loading your bookings...</p>
      )}

      {result.state === 'error' && (
        <LoadProblem
          error={result.error}
          returnTo={href(group, page)}
          onRetry={reload}
        />
      )}

      {result.state === 'ready' && result.data.items.length === 0 && (
        <p>
          {page > 1 ? 'There are no bookings on this page.' : current.empty}{' '}
          {page > 1 ? (
            <Link href={href(group)}>Back to the first page</Link>
          ) : (
            <Link href="/flights">Search flights</Link>
          )}
        </p>
      )}

      {result.state === 'ready' && result.data.items.length > 0 && (
        <>
          <TableScroll label={`${current.label} flight bookings`}>
            <table>
              <caption>{current.label} flight bookings</caption>
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Flight</th>
                  <th scope="col">Date</th>
                  <th scope="col">Passengers</th>
                  <th scope="col">Cabin</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span>Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.items.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.reference ?? 'Not issued yet'}</td>
                    <td>
                      {booking.segments.map((s) => (
                        <div key={s.flightId}>
                          {s.airline.name} {s.flightNumber},{' '}
                          {s.departure.airport.iataCode} to{' '}
                          {s.arrival.airport.iataCode}
                        </div>
                      ))}
                    </td>
                    <td>
                      {booking.segments.map((s) => (
                        <div key={s.flightId}>
                          {s.departure.localDate} {s.departure.localTime}
                        </div>
                      ))}
                    </td>
                    <td>{passengerSummary(booking)}</td>
                    <td>
                      {[
                        ...new Set(booking.segments.map((s) => s.cabinClass)),
                      ].join(', ')}
                    </td>
                    <td>{booking.statusLabel}</td>
                    <td>
                      <Link href={`/flights/bookings/${booking.id}`}>
                        View
                        <span> booking {booking.reference ?? ''}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <Pager
            group={group}
            page={result.data.page}
            total={result.data.total}
            limit={result.data.limit}
          />
        </>
      )}
    </>
  );
}

function Pager({
  group,
  page,
  total,
  limit,
}: {
  group: BookingGroup;
  page: number;
  total: number;
  limit: number;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages">
      {page > 1 ? (
        <Link href={href(group, page - 1)}>Previous</Link>
      ) : (
        <span aria-disabled="true">Previous</span>
      )}{' '}
      Page {page} of {pages}{' '}
      {page < pages ? (
        <Link href={href(group, page + 1)}>Next</Link>
      ) : (
        <span aria-disabled="true">Next</span>
      )}
    </nav>
  );
}
