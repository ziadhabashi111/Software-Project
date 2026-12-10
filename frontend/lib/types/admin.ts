import type { Role, UserStatus } from './common';

/** The two kinds of provider an admin manages (ACC-13, ACC-15). */
export type ProviderType = 'airline' | 'hotel';

/** The filters of `GET /admin/accounts` (ACC-14). */
export interface AccountFilters {
  search?: string;
  role?: Role;
  status?: UserStatus;
  page: number;
}

/** `POST /admin/moderators` (ACC-13). */
export interface CreateModeratorRequest {
  name: string;
  email: string;
  role: 'airline_moderator' | 'hotel_moderator';
  /** The one airline or hotel this moderator manages. */
  providerId: string;
  temporaryPassword: string;
}

/** `POST /admin/users/:id/reset-password` (ACC-07a). */
export interface ResetPasswordRequest {
  temporaryPassword: string;
}

/** What `PATCH /admin/providers/:type/:id/(de)activate` answers (ACC-15). */
export interface ProviderState {
  id: string;
  type: ProviderType;
  name: string;
  active: boolean;
  /** False when the provider was already in the requested state. */
  changed: boolean;
}

/** A provider as the public `GET /airlines/:id` or `/hotels/:id` shows it. */
export interface ProviderSummary {
  id: string;
  name: string;
  isActive: boolean;
}
