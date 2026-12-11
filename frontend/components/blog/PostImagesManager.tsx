'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { addPostImages, removePostImage } from '@/lib/api/blog';
import { revalidatePublic } from '@/lib/revalidate';
import { POST_LIMITS, type PostImage, type PostView } from '@/lib/types/blog';
import { errorMessage, sectionTitleClassName } from './errors';
import { checkImages } from './image-rules';

/** BLG-10, GEN-08: add and remove the images of a saved post. */
export function PostImagesManager({ post }: { post: PostView }) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<PostImage[]>(post.images);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<PostImage | null>(null);

  async function after(updated: PostView, message: string) {
    setImages(updated.images);
    if (updated.status === 'published') await revalidatePublic('post', updated.id);
    toast.show(message, 'success');
    router.refresh();
  }

  async function onPick(files: File[]) {
    if (files.length === 0) return;
    const problem = checkImages(files, images.length);
    setError(problem ?? undefined);
    if (problem) return;
    setBusy(true);
    try {
      await after(await addPostImages(post.id, files), files.length === 1 ? 'Image added.' : 'Images added.');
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
      await after(await removePostImage(post.id, target.id), 'Image removed.');
      setTarget(null);
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusy(false);
    }
  }

  const left = POST_LIMITS.images - images.length;

  return (
    <section aria-labelledby="images-title" className="mt-6 rounded-lg border border-border bg-surface p-4 sm:p-6">
      <h2 id="images-title" className={sectionTitleClassName}>
        Images ({images.length}/{POST_LIMITS.images})
      </h2>
      {images.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">No images yet.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, i) => (
            <li key={image.id} className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted upload (GEN-08) */}
              <img
                src={image.url}
                alt={`Image ${i + 1} of ${post.title}`}
                className="h-32 w-full rounded-md border border-border object-cover"
              />
              <button
                type="button"
                className="self-start text-xs text-danger hover:underline"
                onClick={() => setTarget(image)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <label htmlFor="add-images" className="mb-1 block text-sm font-medium text-ink">
          Add images
        </label>
        <input
          ref={inputRef}
          id="add-images"
          type="file"
          accept="image/jpeg,image/png"
          multiple
          disabled={busy || left <= 0}
          onChange={(e) => void onPick(Array.from(e.target.files ?? []))}
          aria-describedby="add-images-help"
          className="block w-full text-sm text-ink"
        />
        <p id="add-images-help" className="mt-1 text-xs text-ink-muted">
          {left > 0
            ? `JPG or PNG, up to 5 MB each. ${left} more allowed.`
            : 'This post has the most images allowed. Remove one to add another.'}
        </p>
        {busy && <p role="status" className="mt-1 text-xs text-ink-muted">Uploading…</p>}
        {error && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {error}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={target !== null}
        title="Remove this image?"
        confirmLabel="Remove image"
        busy={busy}
        onConfirm={onRemove}
        onCancel={() => setTarget(null)}
      >
        The image is removed from the post and deleted.
      </ConfirmDialog>
    </section>
  );
}
