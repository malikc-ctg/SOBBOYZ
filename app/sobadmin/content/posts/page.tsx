'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Loader2, Plus } from 'lucide-react';
import { useMe } from '@/components/content/Me';
import { PostList } from '@/components/content/PostList';
import { SyncNote } from '@/components/content/SyncNote';
import { Empty, PageTitle, Platforms, Problem, Section, StatusTag } from '@/components/content/parts';
import { useApi, useSync } from '@/components/content/useApi';
import { Button } from '@/components/ui/button';
import { STATUS, nameOfPost, timeOfPost, type Tone } from '@/lib/content/status';
import { addDays, formatDay, formatTimeShort, monthGrid, torontoDay } from '@/lib/content/time';
import type { PostCard, SyncState } from '@/lib/content/views';
import { cn } from '@/lib/utils';

const EDGE: Record<Tone, string> = {
  quiet: 'border-l-muted-foreground/60',
  todo: 'border-l-amber-500',
  busy: 'border-l-sky-500',
  good: 'border-l-emerald-500',
  bad: 'border-l-red-500',
};

const shiftMonth = (month: string, by: number) => {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
};

export default function PostsPage() {
  const { isAdmin } = useMe();
  const today = torontoDay(new Date());
  const asked = useSearchParams().get('month') ?? '';
  const month = /^20\d{2}-(0[1-9]|1[0-2])$/.test(asked) ? asked : today.slice(0, 7);
  const days = monthGrid(month);
  const { data, error, loading, reload } = useApi<{ posts: PostCard[]; waiting: PostCard[]; sync: SyncState }>(
    `/posts?from=${days[0]}&to=${addDays(days[days.length - 1], 1)}`
  );
  useSync(reload);

  const byDay = new Map<string, PostCard[]>();
  for (const post of data?.posts ?? []) {
    const day = torontoDay(timeOfPost(post)!);
    byDay.set(day, [...(byDay.get(day) ?? []), post]);
  }
  byDay.forEach((posts) => posts.sort((a, b) => timeOfPost(a)!.localeCompare(timeOfPost(b)!)));
  const planned = days.filter((day) => day.startsWith(month) && byDay.has(day));

  const go = (to: string) => window.history.pushState(null, '', `?month=${to}`);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Posts"
        actions={
          isAdmin && (
            <Button asChild className="h-11 md:h-9">
              <Link href="/sobadmin/content/posts/new">
                <Plus /> New post
              </Link>
            </Button>
          )
        }
      >
        {data && <SyncNote sync={data.sync} onNews={reload} />}
      </PageTitle>
      {error && <Problem>{error}</Problem>}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Calendar" className="min-w-0 space-y-3 max-xl:order-2">
          <div className="flex items-center gap-1">
            <h2 className="mr-auto text-lg font-bold" aria-live="polite">
              {formatDay(`${month}-01`, { month: 'long', year: 'numeric' })}
            </h2>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Loading" />}
            {month !== today.slice(0, 7) && (
              <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => go(today.slice(0, 7))}>
                This month
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 md:h-9 md:w-9"
              aria-label="Previous month"
              onClick={() => go(shiftMonth(month, -1))}
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 md:h-9 md:w-9"
              aria-label="Next month"
              onClick={() => go(shiftMonth(month, 1))}
            >
              <ChevronRight />
            </Button>
          </div>

          {/* A month grid where there is room for one, a list of days on a phone. */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <div className="grid grid-cols-7 border-b border-border text-center text-xs font-semibold text-muted-foreground">
              {days.slice(0, 7).map((day) => (
                <div key={day} className="py-2">
                  {formatDay(day, { weekday: 'short' })}
                </div>
              ))}
            </div>
            <ul className="grid grid-cols-7">
              {days.map((day, index) => (
                <li
                  key={day}
                  className={cn(
                    'group flex min-h-28 min-w-0 flex-col gap-1 border-border p-1.5',
                    index % 7 !== 6 && 'border-r',
                    index < days.length - 7 && 'border-b',
                    !day.startsWith(month) && 'bg-foreground/[0.03] text-muted-foreground'
                  )}
                >
                  <div className="flex h-7 items-center justify-between">
                    <time
                      dateTime={day}
                      aria-label={formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}
                      aria-current={day === today ? 'date' : undefined}
                      className={cn(
                        'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold',
                        day === today && 'bg-primary text-primary-foreground'
                      )}
                    >
                      {Number(day.slice(8))}
                    </time>
                    {isAdmin && day >= today && <AddPost day={day} className="h-7 w-7" />}
                  </div>
                  {byDay.get(day)?.map((post) => (
                    <CalendarPost key={post.id} post={post} />
                  ))}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 md:hidden">
            {data && !planned.length && <Empty>No posts in this month.</Empty>}
            {planned.map((day) => (
              <div key={day} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className={cn('text-sm font-semibold', day === today && 'text-primary')}>
                    {day === today ? 'Today' : formatDay(day)}
                  </h3>
                  {isAdmin && day >= today && <AddPost day={day} className="h-11 w-11" />}
                </div>
                {byDay.get(day)!.map((post) => (
                  <CalendarPost key={post.id} post={post} roomy />
                ))}
              </div>
            ))}
          </div>
        </section>

        <Section title="Needs you" className="max-xl:order-1">
          {data ? (
            <PostList posts={data.waiting} empty="Nothing is waiting." />
          ) : (
            !error && <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />
          )}
        </Section>
      </div>
    </div>
  );
}

function AddPost({ day, className }: { day: string; className: string }) {
  return (
    <Link
      href={`/sobadmin/content/posts/new?date=${day}`}
      aria-label={`New post on ${formatDay(day)}`}
      className={cn(
        'flex items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className
      )}
    >
      <Plus className="h-4 w-4" aria-hidden />
    </Link>
  );
}

function CalendarPost({ post, roomy }: { post: PostCard; roomy?: boolean }) {
  // Scheduled and published need no label: the day says which it is. Everything else does.
  const unusual = post.status !== 'scheduled' && post.status !== 'published';
  return (
    <Link
      href={`/sobadmin/content/posts/${post.id}`}
      title={`${nameOfPost(post)} (${STATUS[post.status].label})`}
      className={cn(
        'block min-w-0 rounded-md border border-l-4 border-border bg-background/60 text-foreground hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        EDGE[STATUS[post.status].tone],
        roomy ? 'min-h-11 space-y-1 p-2.5' : 'px-1.5 py-1'
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 text-[11px] text-muted-foreground">
        <span className="whitespace-nowrap tabular-nums">{formatTimeShort(timeOfPost(post)!)}</span>
        <Platforms of={post.platforms} className="h-3 w-3" />
      </span>
      <span className={cn('mt-0.5 block truncate font-medium', roomy ? 'text-sm' : 'text-xs')}>{nameOfPost(post)}</span>
      {(roomy || unusual) && <StatusTag status={post.status} className={cn(!roomy && 'mt-0.5 px-1.5 py-0 text-[10px]')} />}
    </Link>
  );
}
