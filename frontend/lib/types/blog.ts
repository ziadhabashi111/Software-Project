import type { Paginated } from './common';

/** Blog, comments, likes and reports, as Swagger documents them (BLG-01..13, GEN-09). */

export type PostStatus = 'draft' | 'published';

export interface PostImage {
  id: string;
  url: string;
}

export interface PostAuthor {
  id: string;
  name: string;
}

/** BLG-12, BLG-13: an itinerary summary shown on author pages and posts. */
export interface PublicItinerarySummary {
  id: string;
  title: string;
  countries: string[];
  startDate: string;
  dayCount: number;
}

/** BLG-13: the itinerary a post links to, as its author sees it. */
export interface LinkedItinerary extends PublicItinerarySummary {
  isPublic: boolean;
}

/** A row of `GET /posts`, `GET /posts/search` and `GET /tags/:tag/posts`. */
export interface PublicPostRow {
  id: string;
  title: string;
  author: PostAuthor;
  date: string;
  excerpt: string;
  tags: string[];
  likeCount: number;
  commentCount: number;
}

/** A row of `GET /posts/mine` (BLG-03). */
export interface MyPostRow {
  id: string;
  title: string;
  status: PostStatus;
  isHidden: boolean;
  date: string;
  tags: string[];
  likeCount: number;
  commentCount: number;
}

/** The full post as its author sees it (`GET /posts/mine/:id`, create, edit). */
export interface PostView {
  id: string;
  title: string;
  body: string;
  tags: string[];
  images: PostImage[];
  status: PostStatus;
  isHidden: boolean;
  date: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  commentCount: number;
  itinerary: LinkedItinerary | null;
}

/** A comment (BLG-05, BLG-07). `author.id` is null for a deactivated account. */
export interface CommentView {
  id: string;
  postId: string;
  author: { id: string | null; name: string };
  body: string;
  isHidden: boolean;
  editedAt: string | null;
  createdAt: string;
}

/** `GET /posts/:id` (BLG-02). `likedByMe` is null for guests. */
export interface PublicPostView {
  id: string;
  title: string;
  author: PostAuthor;
  date: string;
  body: string;
  tags: string[];
  images: PostImage[];
  likeCount: number;
  commentCount: number;
  status: PostStatus;
  isHidden: boolean;
  likedByMe: boolean | null;
  comments: Paginated<CommentView>;
  itinerary: PublicItinerarySummary | null;
}

/** `GET /authors/:id` (BLG-12). */
export interface AuthorPageView {
  id: string;
  name: string;
  joinedAt: string;
  posts: Paginated<PublicPostRow>;
  itineraries: Paginated<PublicItinerarySummary>;
}

/** `POST` and `DELETE /posts/:id/like` (BLG-06). */
export interface LikeState {
  postId: string;
  liked: boolean;
  likeCount: number;
}

export interface PostInput {
  title: string;
  body: string;
  tags: string[];
  status: PostStatus;
}

/** GEN-09: what can be reported. */
export type ReportContentType = 'post' | 'comment' | 'review' | 'itinerary';

export interface ReportView {
  id: string;
  contentType: ReportContentType;
  contentId: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

/** A row of `GET /admin/reports` (GEN-10). */
export interface AdminReportRow {
  id: string;
  contentType: ReportContentType;
  contentId: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: string;
  reporter: { id: string; name?: string; email?: string };
}

export type ReportAction = 'dismiss' | 'hide' | 'delete';

/** Limits from the backend DTOs, used for client hints only (the backend still checks). */
export const POST_LIMITS = {
  title: 150,
  body: 20000,
  tags: 5,
  tagLength: 30,
  images: 5,
  imageBytes: 5 * 1024 * 1024,
  comment: 500,
  reportReason: 500,
} as const;
