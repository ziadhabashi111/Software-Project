'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { addHotelPhotos, removeHotelPhoto } from '@/lib/api/hotels';
import { HOTEL_LIMITS, type HotelPhoto } from '@/lib/types/hotels';
import { errorMessage, sectionClassName, sectionTitleClassName } from './shared';

const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

/** Quick check before uploading (GEN-08). The backend checks the real format again. */
function checkPhotos(files: File[], already: number): string | null {
  const left = HOTEL_LIMITS.photos - already;
  if (files.length > left) {
    return left > 0
      ? `You can add ${left} more photo${left === 1 ? '' : 's'} (5 per hotel).`
      : 'Your hotel already has 5 photos, the most allowed.';
  }
  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `“${file.name}” is not a JPG or PNG image.`;
    }
    if (file.size > HOTEL_LIMITS.photoBytes) {
      return `“${file.name}” is larger than 5 MB.`;
    }
  }
  return null;
}

/** HTL-01, GEN-08: add and remove the hotel's photos. */
export function HotelPhotos({
  hotelId,
  hotelName,
  photos,
}: {
  hotelId: string;
  hotelName: string;
  photos: HotelPhoto[];
}) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<HotelPhoto | null>(null);
  const left = HOTEL_LIMITS.photos - photos.length;

  async function onPick(files: File[]) {
    if (files.length === 0) return;
    const problem = checkPhotos(files, photos.length);
    setError(problem ?? undefined);
    if (problem) return;
    setBusy(true);
    try {
      await addHotelPhotos(hotelId, files);
      toast.show(files.length === 1 ? 'Photo added.' : 'Photos added.', 'success');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function onRemove() {
    if (!target) return;
    setBusy(true);
    try {
      await removeHotelPhoto(hotelId, target.id);
      toast.show('Photo removed.', 'success');
      setTarget(null);
      router.refresh();
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="photos-title" className={sectionClassName}>
      <h2 id="photos-title" className={sectionTitleClassName}>
        Photos ({photos.length}/{HOTEL_LIMITS.photos})
      </h2>
      {photos.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">
          No photos yet. Travellers see these on your hotel page.
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.id} className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted upload (GEN-08) */}
              <img
                src={photo.url}
                alt={`Photo ${i + 1} of ${hotelName}`}
                className="h-32 w-full rounded-md border border-border object-cover"
              />
              <button
                type="button"
                className="self-start text-xs text-danger hover:underline"
                onClick={() => setTarget(photo)}
                disabled={busy}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <label htmlFor="add-photos" className="mb-1 block text-sm font-medium text-ink">
          Add photos
        </label>
        <input
          ref={inputRef}
          id="add-photos"
          type="file"
          accept="image/jpeg,image/png"
          multiple
          disabled={busy || left <= 0}
          onChange={(e) => void onPick(Array.from(e.target.files ?? []))}
          aria-describedby="add-photos-help"
          className="block w-full text-sm text-ink"
        />
        <p id="add-photos-help" className="mt-1 text-xs text-ink-muted">
          {left > 0
            ? `JPG or PNG, up to 5 MB each. ${left} more allowed.`
            : 'Your hotel has the most photos allowed. Remove one to add another.'}
        </p>
        {busy && (
          <p role="status" className="mt-1 text-xs text-ink-muted">
            Working…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {error}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={target !== null}
        title="Remove this photo?"
        confirmLabel="Remove photo"
        busy={busy}
        onConfirm={() => void onRemove()}
        onCancel={() => setTarget(null)}
      >
        The photo is deleted and no longer shown on your hotel page. This cannot be undone.
      </ConfirmDialog>
    </section>
  );
}