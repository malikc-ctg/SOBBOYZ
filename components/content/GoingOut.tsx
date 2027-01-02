'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { STATUS, nameOfPost, timeOfPost } from '@/lib/content/status';
import { addDays, formatDay, formatTimeShort, torontoDay } from '@/lib/content/time';
import type { PostCard } from '@/lib/content/views';
import { cn } from '@/lib/utils';
import { Picture, PlatformIcon } from './parts';

const DAYS = 14;
/** More frames than this would be too small to press. */
const FRAMES = 3;

/** The next two weeks as a strip of film: one frame per day, and every empty frame is a gap to fill. */
export function GoingOut({ today, posts, canWrite }: { today: string; posts: PostCard[]; canWrite: boolean }) {
  const byDay = new Map<string, PostCard[]>();
  for (const post of posts) {
    const day = torontoDay(timeOfPost(post)!);
    byDay.set(day, [...(byDay.get(day) ?? []), post]);
  }
  return (
    // The negative margin lets the strip run to the edge of a phone.
    <ol className="os-recessed -mx-4 flex snap-x gap-1 overflow-x-auto px-4 py-3 md:mx-0 md:rounded-xl md:px-3">
      {Array.from({ length: DAYS }, (_, index) => addDays(today, index)).map((day) => {
        const all = (byDay.get(day) ?? []).sort((a, b) => timeOfPost(a)!.localeCompare(timeOfPost(b)!));
        const shown = all.length > FRAMES ? FRAMES - 1 : all.length;
        return (
          <li key={day} className="w-[5.25rem] shrink-0 snap-start space-y-1.5 lg:w-auto lg:min-w-0 lg:flex-1">
            <p
              className={cn('text-center text-[11px] font-semibold', day === today ? 'text-foreground' : 'text-muted-foreground')}
            >
              {day === today ? 'Today' : formatDay(day, { weekday: 'short' })}{' '}
              <span className="tabular-nums">{Number(day.slice(8))}</span>
            </p>
            <div
              className={cn(
                'flex aspect-[9/16] flex-col gap-0.5 overflow-hidden rounded-md',
                day === today && 'ring-2 ring-primary'
              )}
            >
              {all.length ? (
                <>
                  {all.slice(0, shown).map((post) => (
                    <Frame key={post.id} post={post} />
                  ))}
                  {all.length > shown && (
                    <Link
                      href={`/sobadmin/content/posts?month=${day.slice(0, 7)}`}
                      className="flex h-11 shrink-0 items-center justify-center bg-card text-[11px] font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      {all.length - shown} more
                    </Link>
                  )}
                </>
              ) : canWrite ? (
                <Link
                  href={`/sobadmin/content/posts/new?date=${day}`}
                  className="relative flex h-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-foreground/35 text-[11px] font-semibold text-muted-foreground hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  <span>
                    Gap<span className="sr-only"> on {formatDay(day)}: write a post</span>
                  </span>
                </Link>
              ) : (
                <p className="flex h-full items-center justify-center rounded-md border border-dashed border-foreground/35 text-[11px] text-muted-foreground">
                  Gap
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Frame({ post }: { post: PostCard }) {
  const time = formatTimeShort(timeOfPost(post)!);
  const { label } = STATUS[post.status];
  const routine = post.status === 'scheduled' || post.status === 'published';
  return (
    <Link
      href={`/sobadmin/content/posts/${post.id}`}
      title={`${nameOfPost(post)} (${label})`}
      className="group relative min-h-0 flex-1 overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <Picture src={post.preview_url} className="absolute inset-0 transition-transform duration-300 group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 space-y-0.5 bg-black/70 px-1 py-0.5 text-[10px] font-semibold leading-tight text-white">
        <span className="sr-only">{nameOfPost(post)},</span>
        <span className={routine ? 'sr-only' : 'block truncate text-amber-200'}>{label}</span>
        <span className="flex items-center justify-between gap-1">
          <span className="whitespace-nowrap tabular-nums">{time}</span>
          <span className="flex gap-0.5">
            {post.platforms.length === 1 ? (
              <PlatformIcon platform={post.platforms[0].platform} className="h-2.5 w-2.5" />
            ) : (
              post.platforms.length > 1 && `×${post.platforms.length}`
            )}
          </span>
        </span>
      </span>
    </Link>
  );
}
