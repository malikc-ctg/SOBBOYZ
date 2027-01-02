'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Plus } from 'lucide-react';
import { GoingOut } from '@/components/content/GoingOut';
import { useMe } from '@/components/content/Me';
import { PostList } from '@/components/content/PostList';
import { SetupPanel } from '@/components/content/SetupPanel';
import { SyncNote } from '@/components/content/SyncNote';
import { UploadButton } from '@/components/content/UploadButton';
import { FILE_GRID, FileCard, PageTitle, Picture, PlatformIcon, Problem, Section, Empty } from '@/components/content/parts';
import { useUploads } from '@/components/content/uploads';
import { useApi, useMissingPreviews, useSync } from '@/components/content/useApi';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { LibraryFile } from '@/lib/content/library';
import { platformName } from '@/lib/content/post-rules';
import { formatCount, nameOfPost, timeOfPost } from '@/lib/content/status';
import { addDays, formatDay, torontoDay, torontoTime } from '@/lib/content/time';
import type { HomeData } from '@/lib/content/views';

const greeting = () => {
  const hour = Number(torontoTime(new Date()).slice(0, 2));
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

/** The two weeks ahead in one sentence. */
function outlook({ today, upcoming }: HomeData): string {
  const planned = new Set(upcoming.map((post) => torontoDay(timeOfPost(post)!)));
  const gaps = Array.from({ length: 14 }, (_, index) => addDays(today, index)).filter((day) => !planned.has(day));
  const count = `${upcoming.length} ${upcoming.length === 1 ? 'post' : 'posts'} in the next two weeks`;
  if (!gaps.length) return `${count}, one for every day.`;
  return `${count}. The first empty day is ${gaps[0] === today ? 'today' : formatDay(gaps[0], { weekday: 'long', month: 'long', day: 'numeric' })}.`;
}

export default function ContentHome() {
  const { firstName, isAdmin } = useMe();
  const { data, error, reload } = useApi<HomeData>('/home');
  useSync(reload);

  const { arrived } = useUploads();
  const seen = useRef(arrived);
  useEffect(() => {
    if (seen.current === arrived) return;
    seen.current = arrived;
    void reload();
  }, [arrived, reload]);
  const shown = useMemo(() => (data ? [...data.ready, ...data.fresh] : undefined), [data]);
  useMissingPreviews(shown, () => void reload());

  return (
    <div className="space-y-8">
      <PageTitle
        title={[greeting(), firstName].filter(Boolean).join(', ')}
        actions={
          <>
            <UploadButton />
            {isAdmin && (
              <Button asChild className="h-11 md:h-9">
                <Link href="/sobadmin/content/posts/new">
                  <Plus /> New post
                </Link>
              </Button>
            )}
          </>
        }
      >
        {data && outlook(data)}
      </PageTitle>

      {error && <Problem>{error}</Problem>}
      {isAdmin && <SetupPanel />}
      {!data && !error && <Waiting />}

      {data && (
        <>
          <Section title="Going out" aside={<SyncNote sync={data.sync} onNews={reload} />}>
            <GoingOut today={data.today} posts={data.upcoming} canWrite={isAdmin} />
          </Section>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Section title="Needs you">
              <PostList posts={data.waiting} empty="Nothing is waiting for you." />
            </Section>
            <Section title="Best lately" aside="Last 30 days">
              <Best best={data.best} />
            </Section>
          </div>

          <Files title="Ready to post" files={data.ready} empty="Every final cut in the library has a post." stage="final" />
          <Files title="Fresh footage" files={data.fresh} empty="No raw footage yet. Upload the first clips." />
        </>
      )}
    </div>
  );
}

function Waiting() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-52 rounded-xl bg-card" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-64 rounded-xl bg-card" />
        <Skeleton className="h-64 rounded-xl bg-card" />
      </div>
    </div>
  );
}

function Best({ best }: { best: HomeData['best'] }) {
  if (!best.length) return <Empty>Posts that do clearly better than usual show up here.</Empty>;
  return (
    <ol className="space-y-2">
      {best.map(({ post, platform, views, times }) => (
        <li key={post.id}>
          <Link
            href={`/sobadmin/content/posts/${post.id}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="block aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg">
              <Picture src={post.preview_url} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-1.5 text-xs text-muted-foreground">
                <span className="text-2xl font-black leading-tight text-foreground">{times.toFixed(1)}×</span>
                your {platformName(platform)} average
              </span>
              <span className="block truncate text-sm font-semibold">{nameOfPost(post)}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <PlatformIcon platform={platform} className="h-3 w-3" /> {formatCount(views)} views
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Files({ title, files, empty, stage }: { title: string; files: LibraryFile[]; empty: string; stage?: string }) {
  const router = useRouter();
  const library = `/sobadmin/content/library${stage ? `?stage=${stage}` : ''}`;
  return (
    <Section
      title={title}
      aside={
        <Link
          href={library}
          className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 md:min-h-0"
        >
          Open the library
        </Link>
      }
    >
      {files.length ? (
        <ul className={FILE_GRID}>
          {files.map((file) => (
            <li key={file.id} className="min-w-0">
              <FileCard file={file} onClick={() => router.push(`/sobadmin/content/library?file=${file.id}`)} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{empty}</Empty>
      )}
    </Section>
  );
}
