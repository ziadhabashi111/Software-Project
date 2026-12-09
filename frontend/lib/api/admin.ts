import { api } from '@/lib/api';
import type { CurrentUser } from '@/lib/types/common';
import type {
  CreateModeratorRequest,
  ProviderState,
  ProviderSummary,
  ProviderType,
  ResetPasswordRequest,
} from '@/lib/types/admin';

/** Admin calls made from the browser (mutations and the name lookup). */

/** ACC-13: create a moderator linked to one existing airline or hotel. */
export function createModerator(
  body: CreateModeratorRequest,
): Promise<CurrentUser> {
  return api<CurrentUser>('/admin/moderators', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** ACC-15, ACC-16: suspend a user or moderator. They are signed out at once. */
export function suspendAccount(id: string): Promise<CurrentUser> {
  return api<CurrentUser>(`/admin/accounts/${id}/suspend`, { method: 'PATCH' });
}

/** ACC-15, ACC-16: lift a suspension. Owner-deactivated accounts stay deactivated. */
export function reactivateAccount(id: string): Promise<CurrentUser> {
  return api<CurrentUser>(`/admin/accounts/${id}/reactivate`, {
    method: 'PATCH',
  });
}

/** ACC-07a: set a temporary password; the user must change it at next login. */
export function resetPassword(
  id: string,
  body: ResetPasswordRequest,
): Promise<void> {
  return api<void>(`/admin/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** ACC-15: hide a hotel or airline from search and booking, or bring it back. */
export function setProviderActive(
  type: ProviderType,
  id: string,
  active: boolean,
): Promise<ProviderState> {
  return api<ProviderState>(
    `/admin/providers/${type}/${id}/${active ? 'reactivate' : 'deactivate'}`,
    { method: 'PATCH' },
  );
}

/** The provider behind an id, so the admin sees what a moderator will manage. */
export function lookupProvider(
  type: ProviderType,
  id: string,
): Promise<ProviderSummary> {
  return api<ProviderSummary>(
    `/${type === 'airline' ? 'airlines' : 'hotels'}/${id}`,
  );
}
