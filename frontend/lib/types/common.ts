/**
 * Shared types the shell exports for every module. A module's own response and
 * request types live in `lib/types/<module>.ts`; put only cross-module shapes here.
 */

/** The four roles, exactly as the backend sends them. */
export type Role = 'user' | 'admin' | 'airline_moderator' | 'hotel_moderator';

/** Account status (ACC-12, ACC-16). */
export type UserStatus = 'active' | 'suspended' | 'deactivated';

/** Every booking everywhere uses these five states (GEN-11). */
export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED';

/** The logged-in user as `GET /auth/me` returns them (UserProfile). */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  phone?: string;
  preferredCurrency?: string;
  providerId?: string;
  mustChangePassword: boolean;
  emailVerified: boolean;
  createdAt: string;
}

/**
 * Every paginated list the API returns (GEN-05). Pages start at 1 and `limit`
 * is at most 10.
 */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
