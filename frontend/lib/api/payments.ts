import { api } from '@/lib/api';
import type {
  PaymentBookingType,
  PaymentView,
  RefundView,
} from '@/lib/types/payments';

/** PAY-01: start paying for a booking. Returns the Stripe clientSecret. */
export function startPayment(
  bookingType: PaymentBookingType,
  bookingId: string,
): Promise<PaymentView> {
  return api<PaymentView>('/payments', {
    method: 'POST',
    body: JSON.stringify({ bookingType, bookingId }),
  });
}

/** PAY-01: pay again after a failed attempt. */
export function retryPayment(paymentId: string): Promise<PaymentView> {
  return api<PaymentView>(`/payments/${paymentId}/retry`, { method: 'POST' });
}

/** PAY-01: payment status. */
export function getPayment(paymentId: string): Promise<PaymentView> {
  return api<PaymentView>(`/payments/${paymentId}`);
}

/** PAY-03: refund status. */
export function getRefund(refundId: string): Promise<RefundView> {
  return api<RefundView>(`/refunds/${refundId}`);
}