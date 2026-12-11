import Link from 'next/link';
import { AirlineLoadFailed } from '@/components/airline/AirlineLoadFailed';
import { AirlineProfileForm } from '@/components/airline/AirlineProfileForm';
import { LogoUpload } from '@/components/airline/LogoUpload';
import { getAirline } from '@/lib/api/airline.server';
import { loadForPage } from '@/lib/api/flight-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'My airline', noindex: true });

// Dynamic SSR: this is the moderator's own dashboard, read with their cookies
// on every request. The form that edits the profile is a client island.
export default async function AirlinePage() {
  const viewer = await requireRole(['airline_moderator'], '/airline');
  const loaded =
    viewer.status === 'expired'
      ? ({ ok: false, reason: 'session' } as const)
      : viewer.user.providerId
        ? await loadForPage(() => getAirline(viewer.user.providerId as string))
        : ({ ok: false, reason: 'forbidden' } as const);

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink">My airline</h1>
      {!loaded.ok ? (
        <AirlineLoadFailed reason={loaded.reason} />
      ) : (
        <>
          <section aria-labelledby="profile-heading" className="space-y-3">
            <h2 id="profile-heading" className="text-lg font-semibold text-ink">
              Profile
            </h2>
            <LogoUpload
              airlineId={loaded.data.id}
              airlineName={loaded.data.name}
              logoUrl={loaded.data.logoUrl}
            />
            <AirlineProfileForm airline={loaded.data} />
          </section>
          <section aria-labelledby="work-heading" className="space-y-2">
            <h2 id="work-heading" className="text-lg font-semibold text-ink">
              Flights
            </h2>
            <p className="text-sm text-ink-muted">
              <Link href="/airline/flights" className="text-brand-700 hover:underline">
                See and manage your flights
              </Link>{' '}
              or{' '}
              <Link href="/airline/flights/new" className="text-brand-700 hover:underline">
                create a new one
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </main>
  );
}
