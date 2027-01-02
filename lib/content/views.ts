/** What the content screens read: posts with a picture, the home page and the results. Server only. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { filesById, searchLibrary, type LibraryFile } from './library';
import { isBlank, type ContentPost } from './post-rules';
import { POST_COLUMNS } from './posts';
import { findStandouts, type Standout } from './results';
import { addDays, fromToronto, torontoDay } from './time';

const DAY = 24 * 60 * 60_000;
export const HOME_DAYS = 14;

export interface PostCard extends ContentPost {
  preview_url: string | null;
}

export interface SyncState {
  finished_at: string | null;
  last_event_at: string | null;
  error: string | null;
}

/** Adds the picture to show for each post: its cover or first file, else the platform's own. */
export async function toCards(service: SupabaseClient, posts: ContentPost[]): Promise<PostCard[]> {
  const pictureOf = (post: ContentPost) => post.cover_asset_id ?? post.media_ids[0] ?? null;
  const files = await filesById(service, posts.map(pictureOf));
  return posts.map((post) => ({
    ...post,
    preview_url: files.get(pictureOf(post) ?? '')?.preview_url ?? post.thumbnail_url,
  }));
}

const written = (rows: unknown[] | null) => ((rows ?? []) as ContentPost[]).filter((post) => !isBlank(post));

/** Posts that go out, or went out, between two moments. */
export async function postsBetween(service: SupabaseClient, from: Date, to: Date): Promise<PostCard[]> {
  const within = (column: string) => `and(${column}.gte.${from.toISOString()},${column}.lt.${to.toISOString()})`;
  const { data, error } = await service
    .from('content_posts')
    .select(POST_COLUMNS)
    .or(`${within('scheduled_for')},${within('published_at')}`)
    .order('scheduled_for');
  if (error) throw error;
  return toCards(service, written(data));
}

/** Posts someone has to do something about: ours that are not on their way, and recent failures. */
export async function waitingPosts(service: SupabaseClient): Promise<PostCard[]> {
  const recent = new Date(Date.now() - HOME_DAYS * DAY).toISOString();
  const { data, error } = await service
    .from('content_posts')
    .select(POST_COLUMNS)
    .or(
      'and(origin.eq.app,status.in.(draft,in_review,changes_requested,sending,failed,cancelled)),' +
        `and(origin.neq.outside,status.in.(failed,partial),scheduled_for.gte.${recent})`
    )
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return toCards(service, written(data));
}

export async function publishedSince(service: SupabaseClient, since: Date): Promise<PostCard[]> {
  const posts: ContentPost[] = [];
  const size = 500;
  for (;;) {
    const { data, error } = await service
      .from('content_posts')
      .select(POST_COLUMNS)
      .gte('published_at', since.toISOString())
      .order('published_at', { ascending: false })
      .order('id')
      .range(posts.length, posts.length + size - 1);
    if (error) throw error;
    posts.push(...((data ?? []) as unknown as ContentPost[]));
    if ((data ?? []).length < size) return toCards(service, posts);
  }
}

export async function syncState(service: SupabaseClient): Promise<SyncState> {
  const { data, error } = await service.from('content_sync').select('finished_at, last_event_at, error').single();
  if (error) throw error;
  return data;
}

export interface HomeData {
  today: string;
  waiting: PostCard[];
  /** From the start of today, for two weeks. */
  upcoming: PostCard[];
  best: Standout<PostCard>[];
  /** Finished cuts no post uses yet. */
  ready: LibraryFile[];
  fresh: LibraryFile[];
  sync: SyncState;
}

export async function homeData(service: SupabaseClient): Promise<HomeData> {
  const today = torontoDay(new Date());
  const [waiting, upcoming, published, unused, newest, sync] = await Promise.all([
    waitingPosts(service),
    postsBetween(service, fromToronto(today, '00:00'), fromToronto(addDays(today, HOME_DAYS), '00:00')),
    publishedSince(service, new Date(Date.now() - 90 * DAY)),
    searchLibrary(service, { unusedFinals: true, limit: 6 }),
    searchLibrary(service, { limit: 30 }),
    syncState(service),
  ]);
  return {
    today,
    waiting,
    upcoming,
    best: findStandouts(published, new Date(Date.now() - 30 * DAY)),
    ready: unused.files,
    fresh: newest.files.filter((file) => file.stage !== 'final').slice(0, 6),
    sync,
  };
}

/** A clip, with the posts it ended up in. */
export interface ClipUse {
  id: string;
  name: string;
  stage: string;
  job_number: string | null;
  preview_url: string | null;
  deleted: boolean;
  post_ids: string[];
}

/** Which footage the posts were made from: the chosen clips, or the posted files themselves. */
export async function clipsIn(service: SupabaseClient, posts: ContentPost[]): Promise<ClipUse[]> {
  const uses = new Map<string, string[]>();
  for (const post of posts) {
    for (const id of post.source_ids.length ? post.source_ids : post.media_ids) {
      uses.set(id, [...(uses.get(id) ?? []), post.id]);
    }
  }
  const files = await filesById(service, Array.from(uses.keys()));
  const gone = Array.from(uses.keys()).filter((id) => !files.has(id));
  const names = new Map<string, { original_filename: string; stage: string }>();
  for (let i = 0; i < gone.length; i += 100) {
    const { data, error } = await service
      .from('media_assets')
      .select('id, original_filename, stage')
      .in('id', gone.slice(i, i + 100));
    if (error) throw error;
    for (const row of data ?? []) names.set(row.id, row);
  }
  return Array.from(uses, ([id, post_ids]) => {
    const file = files.get(id);
    return {
      id,
      name: file?.original_filename ?? names.get(id)?.original_filename ?? 'Deleted file',
      stage: file?.stage ?? names.get(id)?.stage ?? 'other',
      job_number: file?.job_number ?? null,
      preview_url: file?.preview_url ?? null,
      deleted: !file,
      post_ids,
    };
  });
}
