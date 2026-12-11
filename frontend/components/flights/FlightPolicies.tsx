import { formatMoney } from '@/lib/format';
import type { BaggagePolicy, CancellationTier } from '@/lib/types/flights';

/**
 * The airline's baggage and cancellation policies (FLT-08, FLT-09), shown on
 * the flight page so the user knows the rules before booking (PAY-02 asks
 * them to accept these at payment).
 */
export function FlightPolicies({
  baggage,
  tiers,
}: {
  baggage: BaggagePolicy | null;
  tiers: CancellationTier[];
}) {
  const sorted = [...tiers].sort((a, b) => b.daysBefore - a.daysBefore);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-2 font-medium text-ink">Extra baggage</h2>
        {baggage ? (
          <p className="text-sm text-ink">
            {formatMoney(baggage.extraBagPrice)} per extra bag, up to{' '}
            {baggage.maxExtraBags} per passenger. An extra bag has the same
            weight limit as the free bags of the cabin.
          </p>
        ) : (
          <p className="text-sm text-ink-muted">
            This airline does not sell extra bags on this flight.
          </p>
        )}
      </section>
      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-2 font-medium text-ink">Cancellation</h2>
        {sorted.length === 0 ? (
          <p className="text-sm text-ink-muted">
            A cancellation by you is not refunded. If the airline cancels the
            flight, you get a full refund.
          </p>
        ) : (
          <>
            <ul className="space-y-1 text-sm text-ink">
              {sorted.map((tier) => (
                <li key={tier.daysBefore}>
                  {tier.daysBefore === 0
                    ? 'On the day of departure'
                    : `At least ${tier.daysBefore} ${tier.daysBefore === 1 ? 'day' : 'days'} before departure`}
                  : <strong>{tier.refundPercent}% refund</strong>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-muted">
              Later than that: no refund. If the airline cancels the flight, you
              get a full refund.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
