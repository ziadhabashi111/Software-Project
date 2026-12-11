import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Forgot password', noindex: true });

/** ACC-07: request a password-reset link by email. */
export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold text-ink">Forgot your password?</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Enter your email and we&apos;ll send you a link to set a new password.
      </p>
      <ForgotPasswordForm />
    </main>
  );
}
