import { api } from '@/lib/api';
import type {
  ChangePasswordRequest,
  Currency,
  UpdateProfileRequest,
} from '@/lib/types/account';
import type { CurrentUser, Paginated } from '@/lib/types/common';

/**
 * ACC-08: change the password. Answers 204 and sets fresh cookies; every other
 * device is signed out. This is also the way out of a temporary password.
 */
export function changePassword(body: ChangePasswordRequest): Promise<void> {
  return api<void>('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/** ACC-09: edit name, phone and preferred currency. Returns the new profile. */
export function updateProfile(body: UpdateProfileRequest): Promise<CurrentUser> {
  return api<CurrentUser>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/**
 * ACC-12: deactivate my own account. The backend insists on `confirm=true`,
 * refuses with 409 `UPCOMING_BOOKINGS` while a Confirmed booking is ahead, and
 * clears the cookies on success.
 */
export function deactivateAccount(): Promise<void> {
  return api<void>('/users/me?confirm=true', { method: 'DELETE' });
}

const PAGE_SIZE = 10;

/** GEN-12: every supported currency. The list is short, so read all the pages. */
export async function listCurrencies(): Promise<Currency[]> {
  const all: Currency[] = [];
  for (let page = 1; ; page += 1) {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    const result = await api<Paginated<Currency>>(`/currencies?${query}`);
    all.push(...result.items);
    if (all.length >= result.total || result.items.length === 0) return all;
  }
}
