'use client';

import { PaymentStep } from '@/components/payment/PaymentStep';

/**
 * The shared payment step for a dearer flight change (FLT-27, PAY-01). The id
 * is the pending change's, not the booking's. `onSuccess` means Stripe
 * accepted the card in the browser; the change page then waits for the
 * backend's webhook to apply the change. Both callbacks must be stable: the
 * payment step starts a new payment when they change.
 */
export interface ChangePaymentSlotProps {
  changeId: string;
  onSuccess: () => void;
  onExpired: () => void;
}

export function ChangePaymentSlot({
  changeId,
  onSuccess,
  onExpired,
}: ChangePaymentSlotProps) {
  return (
    <PaymentStep
      bookingType="flight-change"
      bookingId={changeId}
      onSuccess={onSuccess}
      onExpired={onExpired}
    />
  );
}
