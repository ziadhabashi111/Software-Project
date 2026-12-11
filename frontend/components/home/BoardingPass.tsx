'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { PlaneIcon } from '@/components/ui/PlaneIcon';
import { buildSearchQuery, listAirports } from '@/lib/api/flights';
import { cn } from '@/lib/cn';
import type { Airport } from '@/lib/types/flights';
import { FlapCode } from './FlapCode';

const MAX_TILT = 13;
/**
 * The layers behind the paper that give the ticket its thickness. Each sits a
 * little deeper and lower than the one before; only where the ticket tilts.
 */
const EDGE = [
  '-translate-z-4 translate-y-2.5',
  '-translate-z-3 translate-y-2',
  '-translate-z-2 translate-y-1.5',
  '-translate-z-1 translate-y-1',
  '-translate-z-px translate-y-0.5',
] as const;

/** YYYY-MM-DD of today on this device, for the first date one can pick. */
function localToday(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/**
 * The home page's flight search, drawn as a boarding pass (FLT-11, FLT-12).
 * Like `FlightSearchForm`, it only builds the URL; /flights does the search.
 * A client component, so the page around it stays static: the airport list
 * loads in the browser.
 */
export function BoardingPass({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const ticket = useRef<HTMLFormElement>(null);
  const frame = useRef(0);

  const [airports, setAirports] = useState<Airport[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [minDate, setMinDate] = useState<string>();
  const [trip, setTrip] = useState({
    from: '',
    to: '',
    date: '',
    returnDate: '',
    adults: '1',
  });
  const [problems, setProblems] = useState<Partial<typeof trip>>({});

  const load = useCallback(() => {
    setFailed(false);
    listAirports().then(setAirports, () => setFailed(true));
  }, []);

  useEffect(() => {
    load();
    // After mount: the page is built ahead of time, so "today" is not known then.
    setMinDate(localToday());
    return () => cancelAnimationFrame(frame.current);
  }, [load]);

  function set(change: Partial<typeof trip>) {
    setTrip((current) => ({ ...current, ...change }));
  }

  function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const { currentTarget, clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const box = currentTarget.getBoundingClientRect();
      const x = (clientX - box.left) / box.width - 0.5;
      const y = (clientY - box.top) / box.height - 0.5;
      ticket.current?.style.setProperty(
        '--ry',
        `${(x * 2 * MAX_TILT).toFixed(2)}deg`,
      );
      ticket.current?.style.setProperty(
        '--rx',
        `${(-y * 2 * MAX_TILT).toFixed(2)}deg`,
      );
    });
  }

  function rest() {
    cancelAnimationFrame(frame.current);
    ticket.current?.style.removeProperty('--rx');
    ticket.current?.style.removeProperty('--ry');
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const missing: Partial<typeof trip> = {};
    if (!trip.from) missing.from = 'Choose the airport you fly from.';
    if (!trip.to) missing.to = 'Choose the airport you fly to.';
    else if (trip.from === trip.to)
      missing.to = 'Choose two different airports.';
    if (!trip.date) missing.date = 'Choose a departure date.';
    if (trip.returnDate && trip.date && trip.returnDate < trip.date) {
      missing.returnDate = 'Choose a date after you leave.';
    }
    setProblems(missing);
    const first = Object.keys(missing)[0];
    if (first) {
      document.getElementById(`pass-${first}`)?.focus();
      return;
    }
    const query = buildSearchQuery({
      from: trip.from,
      to: trip.to,
      date: trip.date,
      ...(trip.returnDate ? { returnDate: trip.returnDate } : {}),
      adults: Number(trip.adults),
      children: 0,
      infants: 0,
      sortBy: 'departure',
      order: 'asc',
      page: 1,
    });
    startTransition(() => router.push(`/flights?${query}`));
  }

  const field = (name: keyof typeof trip) => ({
    id: `pass-${name}`,
    name,
    value: trip[name],
    'aria-invalid': problems[name] ? (true as const) : undefined,
    'aria-describedby': problems[name] ? `pass-${name}-error` : undefined,
    className: fieldInputClassName,
  });

  const airportField = (name: 'from' | 'to', label: string) => (
    <FormField label={label} htmlFor={`pass-${name}`} error={problems[name]}>
      <select
        {...field(name)}
        disabled={!airports}
        onChange={(event) => set({ [name]: event.target.value })}
      >
        <option value="">
          {airports
            ? 'Choose an airport'
            : failed
              ? 'Not available'
              : 'Loading airports…'}
        </option>
        {airports?.map((airport) => (
          <option key={airport.iataCode} value={airport.iataCode}>
            {airport.iataCode}, {airport.name}
          </option>
        ))}
      </select>
    </FormField>
  );

  // The plane moves along the line as the ticket is filled in.
  const done = [trip.from, trip.to, trip.date].filter(Boolean).length;

  return (
    <section
      onPointerMove={tilt}
      onPointerLeave={rest}
      className="on-dark bleed relative -mt-8 overflow-hidden bg-brand-900 pb-36 pt-10 text-white sm:pt-14"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-28 overflow-hidden mask-t-from-40% lg:h-72"
      >
        <div className="runway" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4">
        {children}

        <div className="mt-8 animate-land sm:mt-10">
          <form
            ref={ticket}
            onSubmit={onSubmit}
            noValidate
            aria-label="Search flights"
            className="tilt relative text-ink"
          >
            {EDGE.map((depth) => (
              <div
                key={depth}
                aria-hidden="true"
                className={cn(
                  'absolute inset-0 hidden grid-cols-3 lg:grid',
                  depth,
                )}
              >
                <div className="cut-r col-span-2 rounded-lg bg-brand-300" />
                <div className="cut-l rounded-lg bg-signal-deep" />
              </div>
            ))}

            <div className="relative grid transform-3d lg:grid-cols-3">
              <div className="relative flex flex-col justify-between p-5 transform-3d sm:p-8 lg:col-span-2">
                <div
                  aria-hidden="true"
                  className="cut-b absolute inset-0 rounded-lg bg-surface lg:cut-r"
                />
                <div className="relative flex translate-z-8 items-center justify-between gap-3 sm:gap-6">
                  <FlapCode code={trip.from} />
                  <div
                    aria-hidden="true"
                    className="relative h-6 min-w-0 flex-1 overflow-hidden"
                  >
                    <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-brand-300" />
                    <div className="absolute inset-y-0 left-0 right-6">
                      <div
                        className="h-full w-full transition-transform duration-700 ease-out"
                        style={{
                          transform: `translateX(${Math.round((done / 3) * 100)}%)`,
                        }}
                      >
                        <PlaneIcon className="size-6 rotate-90 bg-surface text-brand-600" />
                      </div>
                    </div>
                  </div>
                  <FlapCode code={trip.to} />
                </div>

                <div className="relative mt-6 grid translate-z-2 gap-x-4 sm:mt-8 sm:grid-cols-[1fr_auto_1fr]">
                  {airportField('from', 'From')}
                  <button
                    type="button"
                    aria-label="Swap the two airports"
                    onClick={() => set({ from: trip.to, to: trip.from })}
                    className="mb-4 hidden size-10 items-center justify-center self-start rounded-md border border-field bg-surface shadow-key-light hover:bg-brand-50 active:translate-y-px active:shadow-none sm:mt-6 sm:flex"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="size-5 fill-none stroke-current stroke-2"
                    >
                      <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />
                    </svg>
                  </button>
                  {airportField('to', 'To')}
                </div>
                {failed && (
                  <p
                    role="alert"
                    className="relative translate-z-2 text-sm text-danger"
                  >
                    The airport list did not load.{' '}
                    <button
                      type="button"
                      onClick={load}
                      className="font-semibold underline"
                    >
                      Try again
                    </button>
                  </p>
                )}
              </div>

              <div className="relative p-5 transform-3d sm:p-8">
                <div
                  aria-hidden="true"
                  className="cut-t absolute inset-0 rounded-lg bg-signal lg:cut-l"
                />
                {/* The tear line, between the two notches. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-4 top-0 border-t-2 border-dashed border-brand-900/40 lg:inset-x-auto lg:inset-y-4 lg:left-0 lg:border-l-2 lg:border-t-0"
                />
                <div className="relative translate-z-4">
                  <div className="grid grid-cols-2 gap-x-4">
                    <FormField
                      label="Depart"
                      htmlFor="pass-date"
                      error={problems.date}
                    >
                      <input
                        {...field('date')}
                        type="date"
                        min={minDate}
                        onChange={(event) => set({ date: event.target.value })}
                      />
                    </FormField>
                    <FormField
                      label="Return (optional)"
                      htmlFor="pass-returnDate"
                      error={problems.returnDate}
                    >
                      <input
                        {...field('returnDate')}
                        type="date"
                        min={trip.date || minDate}
                        onChange={(event) =>
                          set({ returnDate: event.target.value })
                        }
                      />
                    </FormField>
                  </div>
                  <FormField label="Adults" htmlFor="pass-adults">
                    <select
                      {...field('adults')}
                      onChange={(event) => set({ adults: event.target.value })}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <Button
                    type="submit"
                    busy={pending}
                    className="w-full text-base"
                  >
                    Search flights
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </div>

        <p className="mt-8 text-sm text-brand-100">
          Travelling with children, or after a certain cabin or price?{' '}
          <Link href="/flights" className="font-semibold text-white underline">
            Use the full search
          </Link>
        </p>
      </div>
    </section>
  );
}
