'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { Chips } from '@/components/content/fields';
import { Empty, PageTitle, Picture, PlatformIcon, Platforms, Problem, Section } from '@/components/content/parts';
import { SyncNote } from '@/components/content/SyncNote';
import { useApi, useSync } from '@/components/content/useApi';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { STAGE_NAMES, type Stage } from '@/lib/content/files';
import { PLATFORMS, platformName } from '@/lib/content/post-rules';
import { reachPlatforms, totalsOf, type Totals } from '@/lib/content/results';
import { formatCount } from '@/lib/content/status';
import { formatDay, torontoDay } from '@/lib/content/time';
import type { ClipUse, SyncState } from '@/lib/content/views';
import { cn } from '@/lib/utils';

interface Answer {
  posts: {
    id: string;
    origin: string;
    name: string;
    published_at: string;
    preview_url: string | null;
    targets: { platform: string; url: string | null; metrics: Record<string, number | null> | null }[];
  }[];
  clips: ClipUse[];
  sync: SyncState;
}

const PERIODS = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '12 months' },
];
const PLATFORM_OPTIONS = [
  { value: '', label: 'All platforms' },
  ...Object.entries(PLATFORMS).map(([value, { name }]) => ({
    value,
    label: (
      <>
        <PlatformIcon platform={value} /> {name}
      </>
    ),
  })),
];
const FIRST_ROWS = 20;

export default function PerformancePage() {
  const [days, setDays] = useState('30');
  const [platform, setPlatform] = useState('');
  const { data, error, loading, reload } = useApi<Answer>(`/performance?days=${days}`);
  useSync(reload);

  const posts = useMemo(
    () =>
      (data?.posts ?? []).flatMap((post) => {
        const targets = post.targets.filter((target) => !platform || target.platform === platform);
        return targets.length ? [{ ...post, targets, totals: totalsOf(targets) }] : [];
      }),
    [data, platform]
  );
  const targets = posts.flatMap((post) => post.targets);
  const totals = totalsOf(targets);
  const reaching = reachPlatforms(targets).map(platformName);

  // A post without numbers yet would pull the average of its clips down for no reason.
  const clips = useMemo(() => {
    const views = new Map(posts.flatMap((post) => (post.totals.views === null ? [] : [[post.id, post.totals.views]])));
    return (data?.clips ?? [])
      .flatMap((clip) => {
        const counted = clip.post_ids.flatMap((id) => views.get(id) ?? []);
        const sum = counted.reduce((total, count) => total + count, 0);
        return counted.length ? [{ ...clip, count: counted.length, average: sum / counted.length }] : [];
      })
      .sort((a, b) => b.average - a.average);
  }, [data, posts]);

  return (
    <div className="space-y-6">
      <PageTitle title="Performance">{data && <SyncNote sync={data.sync} onNews={reload} />}</PageTitle>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Chips label="Period" options={PERIODS} value={days} onChange={setDays} />
        <Chips label="Platform" options={PLATFORM_OPTIONS} value={platform} onChange={setPlatform} oneRow />
      </div>
      {error && <Problem>{error}</Problem>}
      {!data && !error && (
        <div className="space-y-6" aria-busy="true" aria-label="Loading">
          <Skeleton className="h-28 rounded-xl bg-card" />
          <Skeleton className="h-96 rounded-xl bg-card" />
        </div>
      )}
      {data && (
        <div className={cn('space-y-8 transition-opacity', loading && 'opacity-60')}>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile
              label="Posts"
              value={posts.length}
              note={`published in the last ${PERIODS.find(({ value }) => value === days)!.label}`}
            />
            <Tile label="Views" value={totals.views} note={totals.views === null ? 'no numbers yet' : 'on all platforms shown'} />
            <Tile
              label="Reach"
              value={totals.reach}
              note={
                reaching.length
                  ? `reported by ${new Intl.ListFormat('en').format(reaching)}`
                  : totals.views === null
                    ? 'no numbers yet'
                    : 'not reported by these platforms'
              }
            />
            <Tile label="Engagement" value={totals.engagement} note="likes, comments, shares and saves" />
          </dl>
          <Posts posts={posts} />
          <Clips clips={clips} />
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: number | null; note: string }) {
  return (
    <div className="os-glass-card flex flex-col rounded-xl border border-border bg-card p-4">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1">
        <span className="block text-3xl font-black">{value === null ? 'None' : formatCount(value)}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span>
      </dd>
    </div>
  );
}

type Measured = Answer['posts'][number] & { totals: Totals };
type Column = 'published_at' | 'views' | 'reach' | 'engagement';

const COLUMNS: { name: Column; label: string; className?: string }[] = [
  { name: 'published_at', label: 'Published', className: 'hidden w-36 md:table-cell' },
  { name: 'views', label: 'Views', className: 'w-24 md:w-56' },
  { name: 'reach', label: 'Reach', className: 'hidden w-28 sm:table-cell' },
  { name: 'engagement', label: 'Engagement', className: 'hidden w-36 sm:table-cell' },
];

const amount = (post: Measured, column: Column) =>
  column === 'published_at' ? Date.parse(post.published_at) : (post.totals[column] ?? -1);

function Posts({ posts }: { posts: Measured[] }) {
  const [column, setColumn] = useState<Column>('views');
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...posts].sort((a, b) => amount(b, column) - amount(a, column)), [posts, column]);
  const most = Math.max(1, ...posts.map((post) => post.totals.views ?? 0));

  if (!posts.length) return <Empty>No posts went out in this period.</Empty>;
  return (
    <Section title="Posts">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">Posts with their numbers, highest first in the chosen column</caption>
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="p-3 text-left font-semibold">
                Post
              </th>
              {COLUMNS.map(({ name, label, className }) => (
                <th
                  key={name}
                  scope="col"
                  aria-sort={column === name ? 'descending' : undefined}
                  className={cn('font-semibold', name === 'published_at' ? 'text-left' : 'text-right', className)}
                >
                  <button
                    type="button"
                    onClick={() => setColumn(name)}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-1 px-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                      // The arrow stands on the inner side, so that a heading lines up with its numbers.
                      name !== 'published_at' && 'flex-row-reverse',
                      column === name && 'text-foreground'
                    )}
                  >
                    {label}
                    <ArrowDown className={cn('h-3 w-3', column !== name && 'invisible')} aria-hidden />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(all ? sorted : sorted.slice(0, FIRST_ROWS)).map((post) => (
              <tr key={post.id} className="hover:bg-foreground/5">
                <td className="p-2">
                  <Link
                    href={`/sobadmin/content/posts/${post.id}`}
                    className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-md">
                      <Picture src={post.preview_url} />
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span className="block truncate font-semibold" title={post.name}>
                        {post.name.split('\n')[0] || 'Untitled post'}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <Platforms of={post.targets} className="h-3 w-3" />
                        <span className="md:hidden">
                          {formatDay(torontoDay(post.published_at), { month: 'short', day: 'numeric' })}
                        </span>
                        {post.totals.engagement !== null && (
                          <span className="sm:hidden">{formatCount(post.totals.engagement)} engaged</span>
                        )}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="hidden px-3 text-muted-foreground md:table-cell">
                  {formatDay(torontoDay(post.published_at), { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-3">
                  <Bar value={post.totals.views} most={most} />
                </td>
                <td className="hidden px-3 text-right tabular-nums sm:table-cell">
                  <Amount value={post.totals.reach} missing={post.totals.views === null ? 'Not yet' : 'Not given'} />
                </td>
                <td className="hidden px-3 text-right tabular-nums sm:table-cell">
                  <Amount value={post.totals.engagement} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <More shown={all ? sorted.length : Math.min(FIRST_ROWS, sorted.length)} total={sorted.length} onAll={() => setAll(true)} />
    </Section>
  );
}

function Clips({ clips }: { clips: (ClipUse & { count: number; average: number })[] }) {
  const [all, setAll] = useState(false);
  const most = Math.max(1, ...clips.map((clip) => clip.average));
  return (
    <Section title="Footage that performs" aside="Average views of the posts a clip is in">
      {!clips.length ? (
        <Empty>
          Posts written in this app show here which clips they were cut from. Posts made elsewhere have no clips to show.
        </Empty>
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {(all ? clips : clips.slice(0, FIRST_ROWS)).map((clip) => {
              const content = (
                <>
                  <span className="block aspect-[3/4] w-10 shrink-0 overflow-hidden rounded-md">
                    <Picture src={clip.preview_url} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{clip.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[
                        STAGE_NAMES[clip.stage as Stage],
                        clip.job_number,
                        `${clip.count} ${clip.count === 1 ? 'post' : 'posts'}`,
                        clip.deleted && 'deleted from the library',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className="w-16 shrink-0 text-sm md:w-52">
                    <Bar value={clip.average} most={most} />
                  </span>
                </>
              );
              const row = 'flex items-center gap-3 p-2 pr-3';
              return (
                <li key={clip.id}>
                  {clip.deleted ? (
                    <div className={row}>{content}</div>
                  ) : (
                    <Link
                      href={`/sobadmin/content/library?file=${clip.id}`}
                      className={cn(
                        row,
                        'hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
                      )}
                    >
                      {content}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          <More shown={all ? clips.length : Math.min(FIRST_ROWS, clips.length)} total={clips.length} onAll={() => setAll(true)} />
        </>
      )}
    </Section>
  );
}

function Amount({ value, missing = 'Not yet' }: { value: number | null; missing?: string }) {
  return value === null ? (
    <span className="text-xs text-muted-foreground">{missing}</span>
  ) : (
    <>{formatCount(Math.round(value))}</>
  );
}

/** A number with a bar before it: same hue for every row, length against the highest. */
function Bar({ value, most }: { value: number | null; most: number }) {
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="hidden h-3 min-w-0 flex-1 md:block" aria-hidden>
        <span className="block h-full rounded-r bg-primary" style={{ width: `${((value ?? 0) / most) * 100}%` }} />
      </span>
      <span className="w-14 whitespace-nowrap text-right font-semibold tabular-nums">
        <Amount value={value} />
      </span>
    </span>
  );
}

function More({ shown, total, onAll }: { shown: number; total: number; onAll: () => void }) {
  if (shown >= total) return null;
  return (
    <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
      {shown} of {total}
      <Button type="button" variant="outline" className="h-11 md:h-9" onClick={onAll}>
        Show all
      </Button>
    </div>
  );
}
