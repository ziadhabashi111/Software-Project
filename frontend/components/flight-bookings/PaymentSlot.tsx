'use client';

/**
 * Where the shared payment step mounts (PAY-01). This is the only file to
 * change when it lands: render
 *   <PaymentStep bookingType="flight" bookingId={bookingId} onSuccess={onSuccess} onExpired={onExpired} />
 * here. `onSuccess` means Stripe accepted the card in the browser; the
 * checkout then waits for the backend to confirm the booking.
 */
export interface PaymentSlotProps {
  bookingId: string;
  onSuccess: () => void;
  onExpired: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function PaymentSlot(_props: PaymentSlotProps) {
  return (
    <p role="status">
      Payment is not available yet: the payment step is being added.
    </p>
  );
}
