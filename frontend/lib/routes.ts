/** Small route helpers shared by client and server code. */

/** Where a guest is sent to log in and return afterwards (ACC-10). */
export function loginHref(returnTo: string): string {
  return `/login?next=${encodeURIComponent(returnTo)}`;
}

/** The landing route for a role after login (ACC-04). */
export function homeForRole(role: string): string {
  switch (role) {
    case 'admin':
      // No admin dashboard page yet; accounts is the first admin screen.
      return '/admin/accounts';
    case 'airline_moderator':
      return '/airline';
    case 'hotel_moderator':
      return '/hotel-moderator';
    default:
      return '/';
  }
}
