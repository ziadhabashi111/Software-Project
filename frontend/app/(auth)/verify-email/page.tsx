import { VerifyEmail } from '@/components/auth/VerifyEmail';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Verify your email', noindex: true });

/**
 * ACC-02: the target of the emailed link, `/verify-email?token=…`. The token
 * is read on the server only to hand it to the client component, which uses it
 * once in the browser (a link-scanner that does not run scripts cannot spend it).
 */
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const sp = await searchParams;
  const token = Array.isArray(sp.token) ? sp.token[0] : sp.token;

  return (
    <main className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-semibold text-ink">Verify your email</h1>
      <VerifyEmail token={token} />
    </main>
  );
}
