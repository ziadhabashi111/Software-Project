import { api } from '@/lib/api';
import type { Paginated } from '@/lib/types/common';
import type {
  AdminReportRow,
  CommentView,
  LikeState,
  PostInput,
  PostView,
  PublicItinerarySummary,
  PublicPostRow,
  PublicPostView,
  ReportAction,
  ReportContentType,
  ReportView,
} from '@/lib/types/blog';
import { queryString } from './public-content';

/** Blog, comment, like and report calls made from the browser. */

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

/** BLG-01: create a post (draft by default). */
export function createPost(input: PostInput): Promise<PostView> {
  return api<PostView>('/posts', { method: 'POST', ...json(input) });
}

/** BLG-04: edit my post. */
export function updatePost(
  id: string,
  input: Partial<PostInput>,
): Promise<PostView> {
  return api<PostView>(`/posts/${id}`, { method: 'PATCH', ...json(input) });
}

/** BLG-04: delete my post with its comments and images. */
export function deletePost(id: string): Promise<void> {
  return api<void>(`/posts/${id}`, { method: 'DELETE' });
}

/** BLG-10: add JPG/PNG images (multipart field `images`). */
export function addPostImages(id: string, files: File[]): Promise<PostView> {
  const form = new FormData();
  for (const file of files) form.append('images', file);
  return api<PostView>(`/posts/${id}/images`, { method: 'POST', body: form });
}

export function removePostImage(
  id: string,
  imageId: string,
): Promise<PostView> {
  return api<PostView>(`/posts/${id}/images/${imageId}`, { method: 'DELETE' });
}

/** BLG-13: link one of my public itineraries, or null to remove the link. */
export function setPostItinerary(
  id: string,
  itineraryId: string | null,
): Promise<PostView> {
  return api<PostView>(`/posts/${id}/itinerary`, {
    method: 'PATCH',
    ...json({ itineraryId }),
  });
}

/** The post as the signed-in viewer sees it (for `likedByMe`). */
export function getPostForViewer(id: string): Promise<PublicPostView> {
  return api<PublicPostView>(`/posts/${id}`, {}, { redirect: false });
}

/** BLG-06 */
export function likePost(id: string): Promise<LikeState> {
  return api<LikeState>(`/posts/${id}/like`, { method: 'POST' });
}

export function unlikePost(id: string): Promise<LikeState> {
  return api<LikeState>(`/posts/${id}/like`, { method: 'DELETE' });
}

/** BLG-05: comments, oldest first, 10 per page. */
export function listComments(
  postId: string,
  page: number,
): Promise<Paginated<CommentView>> {
  return api<Paginated<CommentView>>(
    `/posts/${postId}/comments${queryString({ page })}`,
    {},
    { redirect: false },
  );
}

export function addComment(postId: string, body: string): Promise<CommentView> {
  return api<CommentView>(`/posts/${postId}/comments`, {
    method: 'POST',
    ...json({ body }),
  });
}

/** BLG-07 */
export function updateComment(id: string, body: string): Promise<CommentView> {
  return api<CommentView>(`/comments/${id}`, {
    method: 'PATCH',
    ...json({ body }),
  });
}

export function deleteComment(id: string): Promise<void> {
  return api<void>(`/comments/${id}`, { method: 'DELETE' });
}

/** BLG-12: more posts or itineraries of an author, after the ISR first page. */
export function getAuthorPage(
  authorId: string,
  page: number,
  itinerariesPage: number,
): Promise<{
  posts: Paginated<PublicPostRow>;
  itineraries: Paginated<PublicItinerarySummary>;
}> {
  return api(
    `/authors/${authorId}${queryString({ page, itinerariesPage })}`,
    {},
    { redirect: false },
  );
}

/** GEN-09: report a post, comment, review or itinerary once. */
export function submitReport(
  contentType: ReportContentType,
  contentId: string,
  reason: string,
): Promise<ReportView> {
  return api<ReportView>('/reports', {
    method: 'POST',
    ...json({ contentType, contentId, reason }),
  });
}

/** GEN-10: resolve an open report (admin). */
export function resolveReport(
  id: string,
  action: ReportAction,
): Promise<unknown> {
  return api(`/admin/reports/${id}`, { method: 'PATCH', ...json({ action }) });
}

export type { AdminReportRow };
