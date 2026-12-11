'use client';

import { Notice } from './BookingParts';

/**
 * Where the shared payment step mounts for a dearer flight change (FLT-27,
 * PAY-01). This is the only file to change when it lands: render
 *   <PaymentStep bookingType="flight-change" bookingId={changeId} onSuccess={onSuccess} onExpired={onExpired} />
 * here. `onSuccess` means Stripe accepted the card in the browser; the change
 * page then waits for the backend's webhook to apply the change.
 */
export interface ChangePaymentSlotProps {
  changeId: string;
  onSuccess: () => void;
  onExpired: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function ChangePaymentSlot(_props: ChangePaymentSlotProps) {
  return (
    <Notice tone="neutral">
      Payment is not available yet: the payment step is being added. The new
      seats stay held until the timer ends; nothing is charged.
    </Notice>
  );
}
