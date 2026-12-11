'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import {
  addPostImages,
  createPost,
  deletePost,
  updatePost,
} from '@/lib/api/blog';
import { revalidatePublic } from '@/lib/revalidate';
import { POST_LIMITS, type PostStatus, type PostView } from '@/lib/types/blog';
import { errorMessage, fieldMessages, textareaClassName } from './errors';
import { checkImages } from './image-rules';
import { PostStatusBadges } from './MyPostsTable';

/** "cairo, Food ,cairo" -> ["cairo", "food"]: the same normalising the backend does. */
function parseTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

function checkFields(title: string, body: string, tags: string[]) {
  const errors: Record<string, string> = {};
  if (!title.trim()) errors.title = 'Title is required.';
  else if (title.trim().length > POST_LIMITS.title) {
    errors.title = `Title can be at most ${POST_LIMITS.title} characters.`;
  }
  if (!body.trim()) errors.body = 'Body is required.';
  if (tags.length > POST_LIMITS.tags) errors.tags = `At most ${POST_LIMITS.tags} tags.`;
  else if (tags.some((t) => t.length > POST_LIMITS.tagLength)) {
    errors.tags = `Each tag can be at most ${POST_LIMITS.tagLength} characters.`;
  }
  return errors;
}

/**
 * Write or edit a post (BLG-01, BLG-03, BLG-04, BLG-08, BLG-10). Drafts are
 * only visible to their author; publishing makes the post public. A client
 * component inside a dynamic server page that loads the post.
 */
export function PostEditor({ post }: { post?: PostView }) {
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [tagText, setTagText] = useState(post?.tags.join(', ') ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<PostStatus | 'save' | 'delete' | null>(null);
  const [confirm, setConfirm] = useState<'unpublish' | 'delete' | 'leave' | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState(
    JSON.stringify([post?.title ?? '', post?.body ?? '', post?.tags.join(', ') ?? '']),
  );

  const tags = useMemo(() => parseTags(tagText), [tagText]);
  const dirty =
    JSON.stringify([title, body, tagText]) !== savedSnapshot || files.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(status: PostStatus, action: PostStatus | 'save') {
    const found = checkFields(title, body, tags);
    if (!post && files.length > 0) {
      const imageError = checkImages(files, 0);
      if (imageError) found.images = imageError;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.show('Please fix the highlighted fields.', 'danger');
      return;
    }
    setBusy(action);
    try {
      const input = { title: title.trim(), body, tags, status };
      let saved = post ? await updatePost(post.id, input) : await createPost(input);
      if (!post && files.length > 0) {
        try {
          saved = await addPostImages(saved.id, files);
        } catch (err) {
          toast.show(`The post was saved, but the images were not: ${errorMessage(err)}`, 'warning');
        }
      }
      setSavedSnapshot(JSON.stringify([title, body, tagText]));
      setFiles([]);
      if (status === 'published' || post?.status === 'published') {
        await revalidatePublic('post', saved.id);
      }
      toast.show(
        status === 'published'
          ? post?.status === 'published'
            ? 'Changes published.'
            : 'Your post is published.'
          : post?.status === 'published'
            ? 'Moved to drafts. Only you can see it now.'
            : 'Draft saved. Only you can see it.',
        'success',
      );
      if (!post) router.replace(`/blog/mine/${saved.id}`);
      else router.refresh();
    } catch (err) {
      setErrors(fieldMessages(err));
      toast.show(errorMessage(err), 'danger');
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  }

  async function onDelete() {
    if (!post) return;
    setBusy('delete');
    try {
      await deletePost(post.id);
      if (post.status === 'published') await revalidatePublic('post', post.id);
      setSavedSnapshot(JSON.stringify([title, body, tagText]));
      toast.show('Post deleted.', 'success');
      router.replace('/blog/mine');
    } catch (err) {
      toast.show(errorMessage(err), 'danger');
      setBusy(null);
      setConfirm(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void save(post?.status ?? 'draft', 'save');
  }

  const isPublished = post?.status === 'published';

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-lg border border-border bg-surface p-4 sm:p-6">
      {post && (
        <div className="mb-4">
          <PostStatusBadges status={post.status} isHidden={post.isHidden} />
          {post.isHidden && (
            <p className="mt-2 text-sm text-warning">
              A moderator hid this post. Only you and the administrators can see it.
            </p>
          )}
        </div>
      )}
      <FormField label="Title" htmlFor="post-title" error={errors.title} required hint={`Up to ${POST_LIMITS.title} characters.`}>
        <input
          id="post-title"
          type="text"
          value={title}
          maxLength={POST_LIMITS.title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'post-title-error' : undefined}
          className={fieldInputClassName}
        />
      </FormField>
      <FormField label="Body" htmlFor="post-body" error={errors.body} required>
        <textarea
          id="post-body"
          rows={12}
          value={body}
          maxLength={POST_LIMITS.body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? 'post-body-error' : undefined}
          className={textareaClassName}
        />
      </FormField>
      <FormField
        label="Tags"
        htmlFor="post-tags"
        error={errors.tags}
        hint={`Separate with commas. Up to ${POST_LIMITS.tags} tags of ${POST_LIMITS.tagLength} characters.${tags.length ? ` Saved as: ${tags.map((t) => `#${t}`).join(' ')}` : ''}`}
      >
        <input
          id="post-tags"
          type="text"
          value={tagText}
          onChange={(e) => setTagText(e.target.value)}
          placeholder="cairo, food"
          aria-invalid={errors.tags ? true : undefined}
          aria-describedby={errors.tags ? 'post-tags-error' : undefined}
          className={fieldInputClassName}
        />
      </FormField>
      {!post && (
        <FormField
          label="Images"
          htmlFor="post-images"
          error={errors.images}
          hint="Optional. JPG or PNG, up to 5 MB each, at most 5. You can add or remove images later too."
        >
          <input
            id="post-images"
            type="file"
            accept="image/jpeg,image/png"
            multiple
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              setFiles(picked);
              const problem = checkImages(picked, 0);
              setErrors((c) => {
                const next = { ...c };
                if (problem) next.images = problem;
                else delete next.images;
                return next;
              });
            }}
            className="block w-full text-sm text-ink"
          />
        </FormField>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {!post && (
          <>
            <Button type="submit" variant="secondary" busy={busy === 'save'} disabled={busy !== null}>
              Save draft
            </Button>
            <Button busy={busy === 'published'} disabled={busy !== null} onClick={() => void save('published', 'published')}>
              Publish
            </Button>
          </>
        )}
        {post && !isPublished && (
          <>
            <Button type="submit" variant="secondary" busy={busy === 'save'} disabled={busy !== null}>
              Save draft
            </Button>
            <Button busy={busy === 'published'} disabled={busy !== null} onClick={() => void save('published', 'published')}>
              Publish
            </Button>
          </>
        )}
        {post && isPublished && (
          <>
            <Button type="submit" busy={busy === 'save'} disabled={busy !== null}>
              Save changes
            </Button>
            <Button variant="secondary" disabled={busy !== null} onClick={() => setConfirm('unpublish')}>
              Move to drafts
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          disabled={busy !== null}
          onClick={() => (dirty ? setConfirm('leave') : router.push('/blog/mine'))}
        >
          Cancel
        </Button>
        {post && (
          <Button variant="danger" className="sm:ml-auto" disabled={busy !== null} onClick={() => setConfirm('delete')}>
            Delete post
          </Button>
        )}
      </div>
      {post && isPublished && !post.isHidden && (
        <p className="mt-3 text-sm">
          <Link href={`/blog/${post.id}`} className="text-brand-700 hover:underline">
            View the published post
          </Link>
        </p>
      )}
      <ConfirmDialog
        open={confirm === 'unpublish'}
        title="Move this post to drafts?"
        confirmLabel="Move to drafts"
        busy={busy === 'draft'}
        onConfirm={() => void save('draft', 'draft')}
        onCancel={() => setConfirm(null)}
      >
        Readers will no longer see it. Its likes and comments are kept, and you can publish it again later.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this post?"
        confirmLabel="Delete post"
        busy={busy === 'delete'}
        onConfirm={onDelete}
        onCancel={() => setConfirm(null)}
      >
        The post is deleted with its comments, likes and images. This cannot be undone.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'leave'}
        title="Leave without saving?"
        confirmLabel="Discard changes"
        onConfirm={() => {
          setSavedSnapshot(JSON.stringify([title, body, tagText]));
          setFiles([]);
          router.push('/blog/mine');
        }}
        onCancel={() => setConfirm(null)}
      >
        Your unsaved changes will be lost.
      </ConfirmDialog>
    </form>
  );
}
