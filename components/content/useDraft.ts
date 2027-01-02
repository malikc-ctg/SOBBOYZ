'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, api } from '@/lib/content/api';
import type { ContentPost, PostContent } from '@/lib/content/post-rules';

const PAUSE_MS = 1200;

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'failed';

/** The editable part of a post, always with the same field order so that two can be compared. */
export function contentOf(post: PostContent): PostContent {
  return {
    title: post.title,
    caption: post.caption,
    platforms: post.platforms.map(({ platform, accountId, caption, tiktok }) => ({
      platform,
      accountId,
      caption,
      ...(tiktok && {
        tiktok: {
          comments: tiktok.comments,
          duets: tiktok.duets,
          stitches: tiktok.stitches,
          ownBrand: tiktok.ownBrand,
        },
      }),
    })),
    media_ids: post.media_ids,
    source_ids: post.source_ids,
    cover_asset_id: post.cover_asset_id,
    cover_ms: post.cover_ms,
    no_client_footage: post.no_client_footage,
    scheduled_for: post.scheduled_for && new Date(post.scheduled_for).toISOString(),
  };
}

const same = (a: PostContent, b: PostContent) => JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));

/** Saves a post while it is being written: after every pause, and at the latest when the page is left. */
export function useDraft(initial: ContentPost) {
  const [content, setContent] = useState(() => contentOf(initial));
  const [state, setState] = useState<SaveState>('saved');
  const [problem, setProblem] = useState<string | null>(null);

  const latest = useRef(content);
  const stored = useRef({ version: initial.version, content });
  /** What was sent without getting an answer. */
  const unanswered = useRef<PostContent[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const change = useCallback((part: Partial<PostContent>) => {
    latest.current = { ...latest.current, ...part };
    setContent(latest.current);
    setState('unsaved');
  }, []);

  /** Saves what is on screen and answers with its version. Saves never overtake each other. */
  const save = useCallback((): Promise<number> => {
    const turn = queue.current.then(async () => {
      const wanted = latest.current;
      if (same(wanted, stored.current.content)) {
        setState('saved');
        return stored.current.version;
      }
      setState('saving');
      const send = () =>
        api<{ post: ContentPost }>(`/posts/${initial.id}`, {
          method: 'PATCH',
          body: { version: stored.current.version, content: wanted },
        });
      try {
        let answer;
        try {
          answer = await send();
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 409) throw error;
          // An earlier save may have arrived although its answer got lost: then that version is ours.
          const { post } = await api<{ post: ContentPost }>(`/posts/${initial.id}`);
          if (post.version !== stored.current.version + 1 || !unanswered.current.some((sent) => same(sent, post))) throw error;
          stored.current = { version: post.version, content: contentOf(post) };
          answer = same(wanted, post) ? { post } : await send();
        }
        stored.current = { version: answer.post.version, content: wanted };
        unanswered.current = [];
        setProblem(null);
        setState(latest.current === wanted ? 'saved' : 'unsaved');
        return answer.post.version;
      } catch (error) {
        unanswered.current.push(wanted);
        setProblem((error as Error).message);
        setState('failed');
        throw error;
      }
    });
    queue.current = turn.catch(() => {});
    return turn;
  }, [initial.id]);

  useEffect(() => {
    if (state !== 'unsaved') return;
    const timer = setTimeout(() => void save().catch(() => {}), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [content, state, save]);

  useEffect(
    () => () => {
      if (!same(latest.current, stored.current.content)) void save().catch(() => {});
    },
    [save]
  );

  useEffect(() => {
    if (state === 'saved') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);

  return { content, change, save, state, problem };
}
