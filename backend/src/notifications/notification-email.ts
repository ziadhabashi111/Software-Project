/**
 * GEN-01-B: a human email subject for each notification type. Unknown types
 * fall back to a generic subject so a new notification type still emails.
 */
const SUBJECTS: Record<string, string> = {
  BOOKING_CONFIRMED: 'Your booking is confirmed',
  FLIGHT_BOOKING_CONFIRMED: 'Your flight booking is confirmed',
  HOTEL_BOOKING_CONFIRMED: 'Your hotel reservation is confirmed',
  FLIGHT_BOOKING_CANCELLED: 'Your flight booking was cancelled',
  HOTEL_BOOKING_CANCELLED: 'Your hotel reservation was cancelled',
  FLIGHT_BOOKING_CHANGED: 'Your flight booking has changed',
  SEATS_ASSIGNED: 'Your seats have been assigned',
  FLIGHT_TIME_CHANGED: 'A flight on your booking has been rescheduled',
  PAYMENT_REFUNDED: 'Your refund has been issued',
  REFUND_ISSUED: 'Your refund has been issued',
  ACCOUNT_SUSPENDED: 'Your Safar account has been suspended',
  ACCOUNT_REACTIVATED: 'Your Safar account has been reactivated',
  PROVIDER_DEACTIVATED: 'Your provider has been deactivated',
  PROVIDER_REACTIVATED: 'Your provider has been reactivated',
  MODERATOR_CREATED: 'You have been invited as a Safar moderator',
  REVIEW_REPLIED: 'Someone replied to your review',
};

/** The email subject for a notification type (GEN-01-B). */
export function emailSubjectForType(type: string): string {
  return SUBJECTS[type] ?? 'You have a new Safar notification';
}
