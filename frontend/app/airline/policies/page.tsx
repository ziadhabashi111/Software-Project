import { AirlineLoadFailed } from '@/components/airline/AirlineLoadFailed';
import { BaggagePolicyForm } from '@/components/airline/BaggagePolicyForm';
import { CancellationPolicyForm } from '@/components/airline/CancellationPolicyForm';
import { getAirline } from '@/lib/api/airline.server';
import { loadForPage } from '@/lib/api/flight-bookings.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Airline policies', noindex: true });

// Dynamic SSR: the airline's current policies are read with the moderator's
// cookies on every request; the two forms that change them are client islands.
export default async function AirlinePoliciesPage() {
  const viewer = await requireRole(['airline_moderator'], '/airline/policies');
  const loaded =
    viewer.status === 'expired'
      ? ({ ok: false, reason: 'session' } as const)
      : viewer.user.providerId
        ? await loadForPage(() => getAirline(viewer.user.providerId as string))
        : ({ ok: false, reason: 'forbidden' } as const);

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink">Policies</h1>
      {!loaded.ok ? (
        <AirlineLoadFailed reason={loaded.reason} />
      ) : (
        <>
          <section aria-labelledby="baggage-heading" className="space-y-3">
            <h2 id="baggage-heading" className="text-lg font-semibold text-ink">
              Extra baggage
            </h2>
            <BaggagePolicyForm airlineId={loaded.data.id} policy={loaded.data.baggagePolicy} />
          </section>
          <section aria-labelledby="cancellation-heading" className="space-y-3">
            <h2 id="cancellation-heading" className="text-lg font-semibold text-ink">
              Cancellation and refunds
            </h2>
            <p className="text-sm text-ink-muted">
              A traveller who cancels gets the refund of the tier with the
              highest number of days that does not exceed the days left before
              departure. If no tier applies, the refund is 0%. If you cancel a
              flight yourself, every traveller is refunded in full.
            </p>
            <CancellationPolicyForm airlineId={loaded.data.id} tiers={loaded.data.cancellationPolicy} />
          </section>
        </>
      )}
    </main>
  );
}
