'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Copy, ExternalLink, Loader2, RotateCcw, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/content/api';
import type { LibraryFile } from '@/lib/content/library';
import { byPlatform, captionFor, jobsWithoutPermission, platformName, type ContentPost } from '@/lib/content/post-rules';
import { reachOf } from '@/lib/content/results';
import { formatCount, legStatus, nameOfPost, timeOfPost } from '@/lib/content/status';
import { formatWhen } from '@/lib/content/time';
import type { PostCard } from '@/lib/content/views';
import { Photos } from './Composer';
import { useMe } from './Me';
import { MediaView } from './MediaView';
import { Empty, Picture, PlatformIcon, Problem, Section, StatusTag, Tag } from './parts';
import { useFocusReturn } from './useFocusReturn';

export interface People {
  created: string | null;
  submitted: string | null;
  approved: string | null;
}

const LOOK_AGAIN_MS = 5000;
const ASK_ZERNIO_MS = 30_000;

/** Whether the next look may show something new by itself. */
const isMoving = (post: ContentPost) =>
  post.status === 'sending' ||
  post.status === 'publishing' ||
  (post.status === 'scheduled' && Date.parse(post.scheduled_for ?? '') < Date.now());

/** What to do about a post whose client withdrew permission after it left the app. */
function withoutPermission(post: ContentPost): string | null {
  if (post.status === 'sending') return 'It is taken back once it is sent.';
  if (post.status === 'scheduled') return 'Take it back before it goes out.';
  const out = post.status === 'publishing' || post.targets.some((leg) => leg.status === 'published' && !leg.removed_at);
  return out ? 'Remove it on each platform.' : null;
}

/** A post as it stands: on its way, out, or not yours to change. */
export function PostView({
  post,
  files,
  people,
  reload,
}: {
  post: PostCard;
  files: LibraryFile[];
  people: People;
  reload: () => Promise<void>;
}) {
  const { isAdmin } = useMe();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const moving = isMoving(post);
  useEffect(() => {
    if (!moving) return;
    const look = setInterval(() => void reload(), LOOK_AGAIN_MS);
    // Zernio reports changes by itself once live updates are on. Until then, ask.
    const ask = setInterval(() => void api('/sync?now=1', { method: 'POST' }).catch(() => {}), ASK_ZERNIO_MS);
    return () => {
      clearInterval(look);
      clearInterval(ask);
    };
  }, [moving, reload]);

  const act = async (action: 'take_back' | 'try_again' | 'duplicate') => {
    setBusy(action);
    try {
      const { post: now } = await api<{ post: ContentPost }>(`/posts/${post.id}/actions`, {
        method: 'POST',
        body: { action },
      });
      setAsking(false);
      if (action === 'duplicate') return router.push(`/sobadmin/content/posts/${now.id}`);
      if (action === 'take_back') toast.success('It is a draft again');
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    await reload();
    setBusy(null);
  };

  const ours = post.origin === 'app';
  const inZernio = post.zernio_post_id !== null;
  const canTakeBack = isAdmin && ours && inZernio && ['scheduled', 'failed', 'cancelled'].includes(post.status);
  const canTryAgain =
    isAdmin &&
    ((inZernio && ['failed', 'partial'].includes(post.status)) || (post.status === 'sending' && Boolean(post.last_error)));

  const byId = new Map(files.map((file) => [file.id, file]));
  const media = post.media_ids.flatMap((id) => byId.get(id) ?? []);
  const sources = post.source_ids.flatMap((id) => byId.get(id) ?? []);
  const refused = ours ? jobsWithoutPermission(post, byId).map((job) => job.number) : [];
  const advice = refused.length ? withoutPermission(post) : null;
  const when = timeOfPost(post);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusTag status={post.status} />
          {when && <span className="text-sm text-muted-foreground">{formatWhen(when)}, Toronto time</span>}
          {moving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden />}
        </div>
        <h1 className="break-words text-2xl font-black tracking-tight">{nameOfPost(post)}</h1>
        {post.status === 'sending' && !post.last_error && (
          <p className="text-sm text-muted-foreground">
            The files are on their way to Zernio. A large video takes a minute or two. You can leave this page.
          </p>
        )}
      </header>

      {post.last_error && <Problem>{post.last_error}</Problem>}
      {advice && (
        <Problem>
          No client permission for {refused.join(', ')}. {advice}
        </Problem>
      )}

      {isAdmin && (canTakeBack || canTryAgain || ours) && (
        <div className="flex flex-wrap gap-2">
          {canTryAgain && (
            <Button type="button" className="h-11 md:h-9" disabled={busy !== null} onClick={() => act('try_again')}>
              {busy === 'try_again' ? <Loader2 className="animate-spin" /> : <RotateCcw />}
              {post.status === 'sending' ? 'Continue sending' : 'Try again'}
            </Button>
          )}
          {canTakeBack && (
            <Button
              type="button"
              variant="outline"
              className="h-11 md:h-9"
              disabled={busy !== null}
              onClick={() => (post.status === 'scheduled' ? setAsking(true) : act('take_back'))}
            >
              {busy === 'take_back' ? <Loader2 className="animate-spin" /> : <Undo2 />}
              {post.status === 'scheduled' ? 'Take back' : 'Back to draft'}
            </Button>
          )}
          {ours && (
            <Button
              type="button"
              variant="outline"
              className="h-11 md:h-9"
              disabled={busy !== null}
              onClick={() => act('duplicate')}
            >
              {busy === 'duplicate' ? <Loader2 className="animate-spin" /> : <Copy />} Duplicate
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:items-start">
        <div className="mx-auto w-full max-w-[13rem] overflow-hidden rounded-2xl border border-border bg-black sm:max-w-[19rem]">
          {media[0]?.kind === 'video' ? (
            <MediaView file={media[0]} className="aspect-[9/16] w-full" />
          ) : media.length ? (
            <Photos photos={media} />
          ) : (
            <div className="aspect-[9/16]">
              <Picture src={post.preview_url} />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-8">
          <Section title="Platforms">
            {post.targets.length ? (
              <ul className="space-y-3">
                {[...post.targets].sort(byPlatform).map((target) => (
                  <Leg key={target.account_id} leg={target} />
                ))}
              </ul>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {post.platforms.map(({ platform, accountId }) => (
                  <li key={accountId}>
                    <Tag>
                      <PlatformIcon platform={platform} /> {platformName(platform)}
                    </Tag>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Caption">
            {post.caption ? (
              <p className="whitespace-pre-line break-words text-sm leading-relaxed">{post.caption}</p>
            ) : (
              <Empty className="py-4">No caption</Empty>
            )}
            {post.platforms
              .filter((target) => target.caption !== null)
              .map((target) => (
                <div key={target.accountId} className="space-y-1 text-sm">
                  <p className="flex items-center gap-2 font-semibold">
                    <PlatformIcon platform={target.platform} /> On {platformName(target.platform)}
                  </p>
                  <p className="whitespace-pre-line break-words leading-relaxed">{captionFor(post, target) || 'No caption'}</p>
                </div>
              ))}
          </Section>

          {sources.length > 0 && (
            <Section title="Made from">
              <ul className="flex flex-wrap gap-2">
                {sources.map((file) => (
                  <li key={file.id}>
                    <Link
                      href={`/sobadmin/content/library?file=${file.id}`}
                      aria-label={`Open ${file.original_filename}`}
                      className="block aspect-[3/4] w-20 overflow-hidden rounded-lg border border-border hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Picture src={file.preview_url} kind={file.kind} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <p className="text-xs text-muted-foreground">
            {ours
              ? [
                  people.created && `Written by ${people.created}`,
                  people.submitted && `sent for approval by ${people.submitted}`,
                  people.approved &&
                    `approved by ${people.approved}${post.approved_at ? `, ${formatWhen(post.approved_at)}` : ''}`,
                ]
                  .filter(Boolean)
                  .join(', ')
              : post.origin === 'zernio'
                ? 'Made directly in Zernio, so it skipped the approval here. Change it there.'
                : 'Posted on the platform itself, outside this app.'}
          </p>
        </div>
      </div>

      <Dialog open={asking} onOpenChange={(open) => !open && !busy && setAsking(false)}>
        <DialogContent {...useFocusReturn()}>
          <DialogHeader>
            <DialogTitle>Take this post back?</DialogTitle>
            <DialogDescription>
              It is removed from Zernio and becomes a draft again. To go out after all, it needs a new approval.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              className="h-11 md:h-9"
              disabled={busy !== null}
              onClick={() => setAsking(false)}
            >
              Leave it scheduled
            </Button>
            <Button type="button" className="h-11 md:h-9" disabled={busy !== null} onClick={() => act('take_back')}>
              {busy && <Loader2 className="animate-spin" />} Take it back
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const NUMBERS = ['views', 'reach', 'likes', 'comments', 'shares', 'saves'] as const;

function Leg({ leg }: { leg: ContentPost['targets'][number] }) {
  const { label, tone } = legStatus(leg);
  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex min-h-6 flex-wrap items-center gap-2">
        <PlatformIcon platform={leg.platform} className="h-4 w-4" />
        <span className="text-sm font-semibold">{platformName(leg.platform)}</span>
        <Tag tone={tone}>{label}</Tag>
        {leg.url && (
          <a
            href={leg.url}
            target="_blank"
            rel="noreferrer"
            className="-my-2 ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-4"
          >
            Open <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">on {platformName(leg.platform)}</span>
          </a>
        )}
      </div>
      {leg.error && <p className="break-words text-sm text-red-900 [.dark_&]:text-red-200">{leg.error}</p>}
      {leg.metrics ? (
        <>
          <dl className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
            {NUMBERS.map((name) => {
              const count = name === 'reach' ? reachOf(leg.metrics) : leg.metrics![name];
              return (
                <div key={name}>
                  <dt className="text-xs capitalize text-muted-foreground">{name}</dt>
                  <dd className={count == null ? 'text-xs leading-7 text-muted-foreground' : 'text-lg font-bold'}>
                    {count == null ? 'Not given' : formatCount(count)}
                  </dd>
                </div>
              );
            })}
          </dl>
          {leg.metrics_synced_at && <p className="text-xs text-muted-foreground">Counted {formatWhen(leg.metrics_synced_at)}</p>}
        </>
      ) : (
        leg.status === 'published' && <p className="text-xs text-muted-foreground">No numbers from the platform yet.</p>
      )}
    </li>
  );
}
