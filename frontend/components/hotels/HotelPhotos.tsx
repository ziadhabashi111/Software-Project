import type { HotelDetails } from '@/lib/types/hotels';

/** The hotel's photos, the first one large (HTL-02). Nothing when it has none. */
export function HotelPhotos({
  name,
  photos,
}: {
  name: string;
  photos: HotelDetails['photos'];
}) {
  if (photos.length === 0) return null;
  const [main, ...others] = photos;
  return (
    <div className="space-y-2">
      {/* Uploads are served by the API at a configurable address, not by Next. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={main.url}
        alt={`${name}, photo 1 of ${photos.length}`}
        width={1200}
        height={800}
        fetchPriority="high"
        className="h-56 w-full rounded-lg object-cover sm:h-96"
      />
      {others.length > 0 && (
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-4">
          {others.map((photo, index) => (
            <li key={photo.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`${name}, photo ${index + 2} of ${photos.length}`}
                width={600}
                height={400}
                loading="lazy"
                className="h-28 w-full rounded-md object-cover sm:h-36"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
