import Link from 'next/link';
import { DeactivateAccount } from '@/components/account/DeactivateAccount';
import { ProfileForm } from '@/components/account/ProfileForm';
import { RequireRole } from '@/lib/auth';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'My account', noindex: true });

/**
 * ACC-09, ACC-12. Static shell: it reads no cookies, and the logged-in check
 * runs in the browser (`RequireRole`), so a guest is sent to login and back.
 * The profile and the deactivation both go through the backend, which checks
 * every field and the upcoming-bookings rule again.
 */
export default function AccountPage() {
  return (
    <main className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold text-ink">My account</h1>
      <RequireRole>
        <ProfileForm />
        <p className="mt-6 text-sm">
          <Link
            href="/account/change-password"
            className="text-brand-700 hover:underline"
          >
            Change my password
          </Link>
        </p>
        <DeactivateAccount />
      </RequireRole>
    </main>
  );
}
