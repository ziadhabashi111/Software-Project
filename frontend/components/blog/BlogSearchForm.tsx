'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { fieldInputClassName } from '@/components/ui/FormField';

/**
 * Keyword search for the blog (BLG-09). The URL is the state: submitting
 * pushes `/blog?q=...`, and the server page reads it, so refresh, back and
 * shared links keep the search.
 */
export function BlogSearchForm({ initialQuery = '' }: { initialQuery?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const keyword = q.trim();
    router.push(keyword ? `/blog?q=${encodeURIComponent(keyword)}` : '/blog');
  }

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label htmlFor="blog-search" className="mb-1 block text-sm font-medium text-ink">
          Search posts
        </label>
        <input
          id="blog-search"
          type="search"
          value={q}
          maxLength={100}
          onChange={(e) => setQ(e.target.value)}
          placeholder="A word from the title, a tag or an author"
          className={fieldInputClassName}
        />
      </div>
      <Button type="submit">Search</Button>
      {initialQuery && (
        <Button variant="secondary" onClick={() => router.push('/blog')}>
          Clear
        </Button>
      )}
    </form>
  );
}
