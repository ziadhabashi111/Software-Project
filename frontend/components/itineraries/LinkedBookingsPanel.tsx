'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  linkBooking,
  listLinkableBookings,
  listLinkedBookings,
  unlinkBooking,
} from '@/lib/api/itinerary-bookings';
import { formatMoney } from '@/lib/format';
import type { DayView } from '@/lib/types/itineraries';
import type {
  BookingOption,
  LinkedBookingView,
} from '@/lib/types/itinerary-bookings';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; links: LinkedBookingView[] };

/** ITN-27: attach a confirmed flight or hotel booking to a day, and list what
 *  is already attached. Linked bookings feed the budget; a cancelled one stays
 *  listed but stops counting. */
export function LinkedBookingsPanel({
  itineraryId,
  days,
}: {
  itineraryId: string;
  days: DayView[];
}) {
  const toast = useToast();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [options, setOptions] = useState<BookingOption[]>([]);
  const [dayId, setDayId] = useState('');
  const [optionKey, setOptionKey] = useState('');
  const [attachBusy, setAttachBusy] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<LinkedBookingView | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const links = await listLinkedBookings(itineraryId);
      setState({ status: 'ready', links });
    } catch {
      setState({ status: 'error' });
    }
  }, [itineraryId]);

  useEffect(() => {
    load();
    listLinkableBookings().then(setOptions, () => setOptions([]));
  }, [load]);

  async function attach() {
    const option = options.find((o) => `${o.type}:${o.id}` === optionKey);
    if (!dayId || !option) return;
    setAttachBusy(true);
    setAttachError(null);
    try {
      await linkBooking(itineraryId, {
        bookingType: option.type,
        bookingId: option.id,
        dayId,
      });
      await load();
      setOptionKey('');
      toast.show('Booking linked.', 'success');
    } catch (err) {
      setAttachError(
        err instanceof ApiRequestError
          ? err.code === 'ALREADY_LINKED' || err.status === 409
            ? 'That booking is not confirmed, or it is already linked.'
            : err.message
          : 'Could not link the booking. Please try again.',
      );
    } finally {
      setAttachBusy(false);
    }
  }

  async function remove() {
    if (!toRemove) return;
    setRemoveBusy(true);
    try {
      await unlinkBooking(itineraryId, toRemove.id);
      await load();
      toast.show('Booking unlinked.', 'success');
    } catch {
      toast.show('Could not unlink the booking.', 'danger');
    } finally {
      setRemoveBusy(false);
      setToRemove(null);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h2 className="mb-1 text-lg font-semibold text-ink">Linked bookings</h2>
      <p className="mb-3 text-sm text-ink-muted">
        Attach your confirmed flights and hotel stays to a day. They feed this
        itinerary&apos;s budget; a cancelled booking stays listed but stops counting.
      </p>

      {state.status === 'loading' && (
        <p className="text-sm text-ink-muted">Loading…</p>
      )}
      {state.status === 'error' && (
        <p role="alert" className="text-sm text-danger">
          Could not load linked bookings.
        </p>
      )}
      {state.status === 'ready' && (
        <>
          {state.links.length === 0 ? (
            <p className="text-sm text-ink-muted">Nothing linked yet.</p>
          ) : (
            <ul className="space-y-2">
              {state.links.map((link) => (
                <li
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{link.title}</span>
                      <Badge tone={link.counted ? 'success' : 'neutral'}>
                        {link.counted ? 'Counts' : 'Not counted'}
                      </Badge>
                    </div>
                    <p className="text-sm text-ink-muted">
                      {link.bookingType === 'flight' ? 'Flight' : 'Hotel'}
                      {link.dayNumber ? ` · Day ${link.dayNumber}` : ''} ·{' '}
                      {link.status} · {formatMoney(link.amount, link.currency)}
                      {link.reference ? ` · ${link.reference}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-sm text-danger hover:underline"
                    onClick={() => setToRemove(link)}
                  >
                    Unlink
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Day" htmlFor="link-day">
              <select
                id="link-day"
                className={fieldInputClassName}
                value={dayId}
                disabled={attachBusy || days.length === 0}
                onChange={(e) => setDayId(e.target.value)}
              >
                <option value="">Choose a day…</option>
                {days.map((day) => (
                  <option key={day.id} value={day.id}>
                    Day {day.number}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Booking" htmlFor="link-booking">
              <select
                id="link-booking"
                className={fieldInputClassName}
                value={optionKey}
                disabled={attachBusy || options.length === 0}
                onChange={(e) => setOptionKey(e.target.value)}
              >
                <option value="">
                  {options.length === 0
                    ? 'No confirmed bookings'
                    : 'Choose a booking…'}
                </option>
                {options.map((o) => (
                  <option key={`${o.type}:${o.id}`} value={`${o.type}:${o.id}`}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <Button
            busy={attachBusy}
            disabled={!dayId || !optionKey}
            onClick={attach}
          >
            Attach booking
          </Button>
          {attachError && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {attachError}
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={toRemove !== null}
        title="Unlink this booking?"
        confirmLabel="Yes, unlink"
        busy={removeBusy}
        onConfirm={remove}
        onCancel={() => {
          if (!removeBusy) setToRemove(null);
        }}
      >
        <p>The booking itself is untouched; only the link to this itinerary is removed.</p>
      </ConfirmDialog>
    </section>
  );
}
