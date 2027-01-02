'use client';

import Link from 'next/link';
import { byUrgency, nameOfPost, timeOfPost } from '@/lib/content/status';
import { formatWhen } from '@/lib/content/time';
import type { PostCard } from '@/lib/content/views';
import { Empty, Picture, Platforms, StatusTag } from './parts';

/** Posts that wait for someone, most urgent first. */
export function PostList({ posts, empty }: { posts: PostCard[]; empty: string }) {
  if (!posts.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {[...posts].sort(byUrgency).map((post) => {
        const when = timeOfPost(post);
        return (
          <li key={post.id}>
            <Link
              href={`/sobadmin/content/posts/${post.id}`}
              className="flex items-center gap-3 p-2.5 hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="block aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-md">
                <Picture src={post.preview_url} />
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nameOfPost(post)}</span>
                  <StatusTag status={post.status} />
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Platforms platforms={post.platforms.map(({ platform }) => platform)} />
                  <span className="truncate">{when ? formatWhen(when) : 'No time set'}</span>
                </span>
                {(post.last_error || post.review_note) && (
                  <span className="line-clamp-2 break-words text-xs">{post.last_error || post.review_note}</span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
