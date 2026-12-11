import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Reset password', noindex: true });

/** ACC-07: the page the reset email links to; the token comes in `?token=`. */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const sp = await searchParams;
  const token = (Array.isArray(sp.token) ? sp.token[0] : sp.token) ?? '';

  return (
    <main className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold text-ink">Set a new password</h1>
      <ResetPasswordForm token={token} />
    </main>
  );
}
