'use server';

import { revalidatePath } from 'next/cache';

/**
 * Server action that refreshes the ISR pages for a piece of public content
 * (shell). Call it from the client right after a mutation succeeds — the
 * author's edit/publish/unpublish/delete, an itinerary visibility toggle, or
 * the admin's hide/delete in the reports queue — so a hidden or deleted item
 * never stays public.
 */
export async function revalidatePublic(
  kind: 'post' | 'itinerary' | 'author',
  id: string,
): Promise<void> {
  switch (kind) {
    case 'post':
      revalidatePath('/blog');
      revalidatePath(`/blog/${id}`);
      break;
    case 'itinerary':
      // The public search and detail pages (ITN-21) are the ISR ones.
      revalidatePath('/itineraries/public');
      revalidatePath(`/itineraries/public/${id}`);
      break;
    case 'author':
      revalidatePath(`/blog/authors/${id}`);
      break;
  }
}
