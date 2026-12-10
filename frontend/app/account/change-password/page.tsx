import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { RequireRole } from '@/lib/auth';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Change password', noindex: true });

/**
 * ACC-08. Static shell: it reads no cookies, and the logged-in check runs in
 * the browser (`RequireRole`), so a guest is sent to login and back. Every role
 * may use it, and it is where a temporary password is replaced.
 */
export default function ChangePasswordPage() {
  return (
    <main className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold text-ink">Change password</h1>
      <RequireRole>
        <ChangePasswordForm />
      </RequireRole>
    </main>
  );
}
