import { POST_LIMITS } from '@/lib/types/blog';

const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

/**
 * Quick client check before an upload (GEN-08): JPG or PNG, up to 5 MB each,
 * at most 5 per post. The backend checks again and its answer is shown too.
 */
export function checkImages(files: File[], alreadyAttached: number): string | null {
  if (alreadyAttached + files.length > POST_LIMITS.images) {
    const left = POST_LIMITS.images - alreadyAttached;
    return left > 0
      ? `You can add ${left} more ${left === 1 ? 'image' : 'images'} (5 per post).`
      : 'This post already has 5 images, the most allowed.';
  }
  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `“${file.name}” is not a JPG or PNG image.`;
    }
    if (file.size > POST_LIMITS.imageBytes) {
      return `“${file.name}” is larger than 5 MB.`;
    }
  }
  return null;
}
