'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useMe } from '@/components/content/Me';
import { Problem } from '@/components/content/parts';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/content/api';
import type { LibraryFile } from '@/lib/content/library';
import { newTarget, type ContentPost, type Platform, type PostContent } from '@/lib/content/post-rules';
import { suggestTime } from '@/lib/content/time';

/** Starts a draft with the files and day in the address, and opens it. */
export default function NewPostPage() {
  const { isAdmin } = useMe();
  const router = useRouter();
  const params = useSearchParams();
  const [problem, setProblem] = useState('');
  const started = useRef(false);
  const here = useRef(true);

  const create = useCallback(async () => {
    setProblem('');
    const list = (name: string) => params.get(name)?.split(',').filter(Boolean) ?? [];
    const media_ids = list('media');
    const source_ids = list('source');
    const day = params.get('date');
    try {
      const [accounts, media] = await Promise.all([
        // Without the accounts the draft still opens, and says there what is wrong.
        api<{ accounts: { id: string; platform: Platform; usable: boolean }[] }>('/accounts').then(
          (answer) => answer.accounts,
          () => []
        ),
        media_ids.length
          ? api<{ files: LibraryFile[] }>(`/assets?ids=${media_ids.join(',')}`).then((answer) => answer.files)
          : [],
      ]);
      const photos = media.some((file) => file.kind === 'image');
      const content: PostContent = {
        title: '',
        caption: '',
        platforms: accounts
          .filter(({ usable, platform }) => usable && !(photos && platform === 'youtube'))
          .map(({ platform, id }) => newTarget(platform, id)),
        media_ids,
        source_ids,
        cover_asset_id: null,
        cover_ms: null,
        no_client_footage: false,
        scheduled_for: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? suggestTime(day).toISOString() : null,
      };
      const { post } = await api<{ post: ContentPost }>('/posts', { method: 'POST', body: content });
      if (here.current) router.replace(`/sobadmin/content/posts/${post.id}`);
    } catch (failure) {
      setProblem((failure as Error).message);
    }
  }, [params, router]);

  useEffect(() => {
    here.current = true;
    if (isAdmin && !started.current) {
      started.current = true;
      void create();
    }
    return () => {
      here.current = false;
    };
  }, [create, isAdmin]);

  if (!isAdmin) return <Problem>Only an admin can write a post.</Problem>;
  if (problem) {
    return (
      <Problem
        action={
          <Button type="button" size="sm" variant="outline" onClick={() => void create()}>
            Try again
          </Button>
        }
      >
        {problem}
      </Problem>
    );
  }
  return <Loader2 className="mx-auto my-24 h-6 w-6 animate-spin text-muted-foreground" aria-label="Starting a post" />;
}
