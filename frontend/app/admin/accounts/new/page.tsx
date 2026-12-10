import { CreateModeratorForm } from '@/components/admin/CreateModeratorForm';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Create moderator', noindex: true });

/**
 * ACC-13. Dynamic SSR for the admin check (their cookies are read on every
 * request); the form itself is a client component.
 */
export default async function CreateModeratorPage() {
  const viewer = await requireRole(['admin'], '/admin/accounts/new');
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold text-ink">Create moderator</h1>
      <CreateModeratorForm />
    </main>
  );
}
