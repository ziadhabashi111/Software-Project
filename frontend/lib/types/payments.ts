export type PaymentBookingType = 'flight' | 'hotel' | 'flight-change';

export interface PaymentView {
  paymentId: string;
  bookingType: PaymentBookingType;
  bookingId: string;
  amount: number;
  currency: string;
  status: string;
  clientSecret?: string;
  holdExpiresAt?: string;
}

export type RefundStatus = 'PENDING' | 'REFUNDED' | 'FAILED';

export interface RefundView {
  refundId: string;
  kind: string;
  bookingType: PaymentBookingType;
  bookingId: string;
  amount: number;
  percentage?: number;
  currency: string;
  status: RefundStatus;
  failureReason?: string;
}