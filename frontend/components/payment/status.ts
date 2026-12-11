import type { Tone } from '@/lib/format';
import type { PaymentBookingType } from '@/lib/types/payments';

export function paymentStatusBadge(status: string): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case 'succeeded':
      return { label: 'Paid', tone: 'success' };
    case 'processing':
      return { label: 'Processing', tone: 'info' };
    case 'requires_payment_method':
    case 'requires_confirmation':
    case 'requires_action':
      return { label: 'Waiting for payment', tone: 'warning' };
    case 'failed':
      return { label: 'Payment failed', tone: 'danger' };
    case 'canceled':
      return { label: 'Cancelled', tone: 'neutral' };
    case 'refunded':
      return { label: 'Refunded', tone: 'info' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

export function refundStatusBadge(status: string): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case 'PENDING':
      return { label: 'Pending', tone: 'warning' };
    case 'REFUNDED':
      return { label: 'Refunded', tone: 'success' };
    case 'FAILED':
      return { label: 'Failed', tone: 'danger' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

/** Where the user pays (or pays again) for this booking. */
export function checkoutPath(
  type: PaymentBookingType,
  id: string,
): string | null {
  if (type === 'flight') return `/flights/book/${id}`;
  if (type === 'hotel') return `/hotels/book/${id}`;
  return null;
}

/** The booking's own details page. */
export function bookingPath(
  type: PaymentBookingType,
  id: string,
): string | null {
  if (type === 'flight') return `/flights/bookings/${id}`;
  if (type === 'hotel') return `/hotels/bookings/${id}`;
  return null;
}