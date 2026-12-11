import Link from 'next/link';
import { LoginForm } from '@/components/auth/LoginForm';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Log in', noindex: true });

/** Reads `?next` (ACC-10) so the form can return the user to where they were. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const sp = await searchParams;
  const next = Array.isArray(sp.next) ? sp.next[0] : sp.next;

  return (
    <main className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold text-ink">Log in</h1>
      <LoginForm next={next} />
      <p className="mt-4 text-sm text-ink-muted">
        <Link href="/forgot-password" className="text-brand-700 hover:underline">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-2 text-sm text-ink-muted">
        New here?{' '}
        <Link href="/register" className="text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
