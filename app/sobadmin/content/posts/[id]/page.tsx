'use client';

import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Composer } from '@/components/content/Composer';
import { useMe } from '@/components/content/Me';
import { PostView, type People } from '@/components/content/PostView';
import { Problem } from '@/components/content/parts';
import { useApi } from '@/components/content/useApi';
import type { LibraryFile } from '@/lib/content/library';
import { isEditable } from '@/lib/content/post-rules';
import type { PostCard } from '@/lib/content/views';

export default function PostPage({ params }: { params: { id: string } }) {
  const { isAdmin } = useMe();
  const { data, error, reload } = useApi<{ post: PostCard; files: LibraryFile[]; people: People }>(`/posts/${params.id}`);

  return (
    <div className="space-y-3">
      <Link
        href="/sobadmin/content/posts"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground md:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All posts
      </Link>
      {error && <Problem>{error}</Problem>}
      {!data && !error && (
        <Loader2 className="mx-auto my-24 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading the post" />
      )}
      {data &&
        (isAdmin && isEditable(data.post) ? (
          <Composer
            // A new version on the server means starting over from it.
            key={`${data.post.id}-${data.post.version}-${data.post.status}`}
            post={data.post}
            files={data.files}
            onMoved={reload}
          />
        ) : (
          <PostView {...data} reload={reload} />
        ))}
    </div>
  );
}
