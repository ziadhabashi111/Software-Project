import Link from 'next/link';
import type { ReactNode } from 'react';

/** Each object lies on the table and turns to face you when you point at it. */
const LYING =
  'shrink-0 transform-3d transition-transform duration-500 ease-out rotate-x-50 -rotate-z-30 group-hover:rotate-x-0 group-hover:-rotate-z-6 group-focus-visible:rotate-x-0 group-focus-visible:-rotate-z-6';

function KeyCard() {
  return (
    <div
      className={`${LYING} relative h-28 w-44 rounded-lg bg-brand-600 p-4 text-white shadow-lift`}
    >
      <div className="absolute inset-x-0 top-9 h-5 bg-brand-900" />
      <p className="absolute bottom-3 left-4 font-display text-2xl font-bold">
        101
      </p>
      <p className="absolute bottom-4 right-4 text-xs">Check in 14:00</p>
    </div>
  );
}

function DayPlan() {
  return (
    <div
      className={`${LYING} relative h-36 w-28 rounded-md bg-surface p-3 text-ink shadow-lift`}
    >
      <p className="border-b-4 border-signal pb-1 font-display text-sm font-bold">
        Day 2
      </p>
      <ul className="mt-2 space-y-1.5 text-xs">
        <li>10:00 Museum</li>
        <li>12:30 Souk</li>
        <li>17:30 Boat</li>
      </ul>
    </div>
  );
}

function Postcard() {
  return (
    <div
      className={`${LYING} relative flex h-28 w-44 gap-3 rounded-md bg-surface p-3 shadow-lift`}
    >
      <div className="flex-1 space-y-2.5 border-r border-border pr-3 pt-3">
        <div className="h-0.5 bg-brand-300" />
        <div className="h-0.5 w-10/12 bg-brand-300" />
        <div className="h-0.5 w-11/12 bg-brand-300" />
        <div className="h-0.5 w-6/12 bg-brand-300" />
      </div>
      <div className="w-14">
        <div className="ml-auto h-11 w-9 rounded-sm border-2 border-dashed border-surface bg-signal" />
        <div className="mt-4 h-0.5 bg-field" />
        <div className="mt-2.5 h-0.5 bg-field" />
      </div>
    </div>
  );
}

const OBJECTS: {
  href: string;
  title: string;
  text: string;
  object: ReactNode;
}[] = [
  {
    href: '/hotels',
    title: 'Book a room',
    text: 'Hotels by city and date, with the rooms that are still free.',
    object: <KeyCard />,
  },
  {
    href: '/itineraries/public',
    title: 'Plan the days',
    text: 'Copy a trip another traveller has shared, then make it yours.',
    object: <DayPlan />,
  },
  {
    href: '/blog',
    title: 'Read the stories',
    text: 'What travellers wrote once they were home.',
    object: <Postcard />,
  },
];

/** The rest of the trip on the home page: hotels, itineraries and the blog. */
export function TripObjects() {
  return (
    <section aria-labelledby="rest-title" className="pt-14">
      <h2 id="rest-title" className="text-2xl font-bold text-ink">
        Then sort out the rest of the trip
      </h2>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-3">
        {OBJECTS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="group flex items-center gap-4 rounded-lg py-4 sm:flex-col sm:items-start"
            >
              <span
                aria-hidden="true"
                className="flex h-32 w-36 shrink-0 scale-75 items-center justify-center perspective-distant sm:h-52 sm:w-full sm:scale-100"
              >
                {item.object}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold text-ink group-hover:underline">
                  {item.title}
                </span>
                <span className="mt-1 block text-ink-muted">{item.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
