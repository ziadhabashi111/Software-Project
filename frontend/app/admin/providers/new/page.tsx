import { CreateProviderForm } from '@/components/admin/CreateProviderForm';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { listCities, listCountries } from '@/lib/api/hotels.server';
import { requireRole } from '@/lib/auth.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'Create airline or hotel', noindex: true });

/**
 * /admin/providers/new?type=hotel|airline (FLT-01, HTL-01).
 * Dynamic SSR for the admin check (their cookies on every request); the city
 * and country lists are read on the server and the form is a client component.
 */
export default async function CreateProviderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { type } = await searchParams;
  const initialType = type === 'airline' ? 'airline' : 'hotel';
  const viewer = await requireRole(['admin'], `/admin/providers/new?type=${initialType}`);
  if (viewer.status === 'expired') {
    return (
      <main>
        <SessionRefresh />
      </main>
    );
  }
  const [cities, countries] = await Promise.all([listCities(), listCountries()]);
  return (
    <main className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold text-ink">Create airline or hotel</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Create the profile first, then its moderator, who manages it.
      </p>
      <CreateProviderForm
        cities={cities}
        countries={countries}
        initialType={initialType}
      />
    </main>
  );
}
