'use client';

import { PaymentStep } from '@/components/payment/PaymentStep';

export interface PaymentSlotProps {
  bookingId: string;
  onSuccess: () => void;
  onExpired: () => void;
}

export function PaymentSlot({
  bookingId,
  onSuccess,
  onExpired,
}: PaymentSlotProps) {
  return (
    <PaymentStep
      bookingType="flight"
      bookingId={bookingId}
      onSuccess={onSuccess}
      onExpired={onExpired}
    />
  );
}
