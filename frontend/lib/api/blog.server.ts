import { ApiRequestError } from '@/lib/api';
import { serverApi } from '@/lib/api.server';
import type { Paginated } from '@/lib/types/common';
import type {
  AdminReportRow,
  MyPostRow,
  PostStatus,
  PostView,
} from '@/lib/types/blog';
import { queryString } from './public-content';

/** Blog reads made while rendering on the server. */

/** BLG-03: my posts, drafts included. */
export function listMyPosts(
  page: number,
  status?: PostStatus,
): Promise<Paginated<MyPostRow>> {
  return serverApi(`/posts/mine${queryString({ page, status })}`);
}

/** BLG-04: one of my posts for editing. */
export function getMyPost(id: string): Promise<PostView> {
  return serverApi(`/posts/mine/${encodeURIComponent(id)}`);
}

/** GEN-10: open reports for the admin queue. */
export function listOpenReports(page: number): Promise<Paginated<AdminReportRow>> {
  return serverApi(`/admin/reports${queryString({ page })}`);
}

/**
 * Why a signed-in page could not load:
 * - `session`: the access token expired (401); refresh in the browser and re-render.
 * - `forbidden`: this role may not see it (403).
 * - `missing`: no such item of yours (404, or a malformed id).
 */
export type LoadFailure = 'session' | 'forbidden' | 'missing';

export type Loaded<T> =
  | { ok: true; data: T }
  | { ok: false; reason: LoadFailure };

export async function load<T>(read: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await read() };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      if (error.status === 401) return { ok: false, reason: 'session' };
      if (error.status === 403) return { ok: false, reason: 'forbidden' };
      if (error.status === 404 || error.status === 400) {
        return { ok: false, reason: 'missing' };
      }
    }
    throw error;
  }
}
