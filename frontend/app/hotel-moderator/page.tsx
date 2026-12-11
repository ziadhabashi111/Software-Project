import { HotelPhotos } from '@/components/hotel-moderator/HotelPhotos';
import { HotelProfileForm } from '@/components/hotel-moderator/HotelProfileForm';
import { LoadFailed, NoHotel } from '@/components/hotel-moderator/PageStates';
import { PoliciesForm } from '@/components/hotel-moderator/PoliciesForm';
import { pageTitleClassName } from '@/components/hotel-moderator/shared';
import { SessionRefresh } from '@/components/ui/SessionRefresh';
import { getMyHotel, requireHotelModerator } from '@/lib/api/hotels.server';
import { loadForPage } from '@/lib/load.server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'My hotel', noindex: true });

/**
 * /hotel-moderator: profile, photos, check-in/out times and cancellation tiers
 * (HTL-01, HTL-09, HTL-10). Dynamic SSR: it reads the moderator's own hotel with
 * their cookies on every request; the forms are client components that save
 * through the API and then re-render this page.
 */
export default async function HotelModeratorPage() {
  const viewer = await requireHotelModerator('/hotel-moderator');
  if (viewer.status === 'expired') return <main><SessionRefresh /></main>;
  if (viewer.status === 'no-hotel') return <main><NoHotel /></main>;

  const loaded = await loadForPage(() => getMyHotel(viewer.hotelId));
  if (!loaded.ok) {
    return (
      <main>
        <h1 className={`${pageTitleClassName} mb-4`}>My hotel</h1>
        <LoadFailed reason={loaded.reason} what="your hotel" />
      </main>
    );
  }
  const hotel = loaded.data;

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className={pageTitleClassName}>{hotel.name}</h1>
        {!hotel.isActive && (
          <p role="status" className="mt-2 rounded-md bg-warning-bg p-3 text-sm text-warning">
            An administrator has deactivated this hotel. Travellers cannot find or book it
            until it is reactivated. You can still edit it.
          </p>
        )}
      </div>
      <HotelProfileForm hotel={hotel} />
      <HotelPhotos hotelId={hotel.id} hotelName={hotel.name} photos={hotel.photos} />
      <PoliciesForm hotel={hotel} />
    </main>
  );
}