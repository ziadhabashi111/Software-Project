import { api } from '@/lib/api';
import type { HotelReview } from '@/lib/types/hotel-bookings';

/**
 * HTL-26: the hotel moderator's answers to reviews of their own hotel, called
 * from the browser. The backend refuses any other hotel's review (403).
 */

/** Post the hotel's reply (1-1000 characters). A second call changes its text. */
export function replyToReview(id: string, text: string): Promise<HotelReview> {
  return api<HotelReview>(`/reviews/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

/** Remove the hotel's reply. */
export function removeReviewReply(id: string): Promise<void> {
  return api<void>(`/reviews/${id}/reply`, { method: 'DELETE' });
}
