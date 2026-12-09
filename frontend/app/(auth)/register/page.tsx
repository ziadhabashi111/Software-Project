import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Create your account', noindex: true });

export default function RegisterPage() {
  return (
    <main className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold text-ink">Create your account</h1>
      <RegisterForm />
      <p className="mt-4 text-sm text-ink-muted">
        Already have an account?{' '}
        <Link href="/login" className="text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </main>
  );
}
