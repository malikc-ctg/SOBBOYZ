/**
 * Keeping up with Zernio: what is scheduled, what went out, what failed and how
 * it is doing. Live updates arrive through the webhook; this catches anything
 * they missed. Server only.
 */
import { createElement } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import PostFailed from '@/emails/content/PostFailed';
import { sendEmail } from '@/lib/resend';
import { isPlatform } from './post-rules';
import { applyZernioPost, refreshPost, resumeSending, stopRefused } from './posts';
import { deleteObject, isStorageConfigured } from './r2';
import { listAccounts, listMetrics, listPosts, type ZernioMetricRow } from './zernio';

const DAY = 24 * 60 * 60_000;
const daysAgo = (count: number) => new Date(Date.now() - count * DAY);

/** Runs `work` on every item, a few at a time. One failure is logged and does not stop the rest. */
async function forEach<T>(items: T[], work: (item: T) => Promise<unknown>): Promise<void> {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      await work(item).catch((error) => console.error('Content sync skipped an item', error));
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
}

function chunks<T>(items: T[], size = 100): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}

/**
 * Exchanges news with Zernio, unless that was done within `minAgeMinutes`.
 * Answers whether it ran.
 */
export async function runSync(service: SupabaseClient, minAgeMinutes: number): Promise<boolean> {
  const { data: claim, error } = await service
    .from('content_sync')
    .update({ started_at: new Date().toISOString() })
    .or(`started_at.is.null,started_at.lt.${new Date(Date.now() - minAgeMinutes * 60_000).toISOString()}`)
    .eq('id', true)
    .select('finished_at')
    .maybeSingle();
  if (error) throw error;
  if (!claim) return false;

  // Normally a few days back, but never with a gap. The first complete run brings in a year of history.
  const last = claim.finished_at ? Date.parse(claim.finished_at) : 0;
  const since = (days: number) => new Date(Math.max(daysAgo(365).getTime(), Math.min(daysAgo(days).getTime(), last - DAY)));
  const steps = [
    () => resumeSending(service),
    () => syncPosts(service, since(3)),
    () => stopRefused(service),
    () => syncResults(service, since(90)),
    () => alertFailures(service),
    () => removeDeletedFiles(service),
    () => removeBlankDrafts(service),
  ];
  let problem: string | null = null;
  for (const step of steps) {
    try {
      await step();
    } catch (failure) {
      console.error('Content sync step failed', failure);
      problem ??= (failure as Error).message || 'Unknown problem';
    }
  }

  await service
    .from('content_sync')
    .update(problem ? { error: problem } : { finished_at: new Date().toISOString(), error: null })
    .eq('id', true);
  return true;
}

async function syncPosts(service: SupabaseClient, since: Date): Promise<void> {
  const remote = await listPosts(since, daysAgo(-400));
  await forEach(remote, (post) => applyZernioPost(service, post));

  // Deleted posts are missing from the list, so look at each one we still expect.
  const seen = new Set(remote.map((post) => post.id));
  const { data, error } = await service
    .from('content_posts')
    .select('zernio_post_id')
    .in('status', ['scheduled', 'publishing'])
    .not('zernio_post_id', 'is', null);
  if (error) throw error;
  const unseen = (data ?? []).map((row) => row.zernio_post_id as string).filter((id) => !seen.has(id));
  await forEach(unseen, (id) => refreshPost(service, id));
}

// ---------------------------------------------------------------- results

const keyOf = (row: Pick<ZernioMetricRow, 'platform' | 'platformPostId'>) => `${row.platform}:${row.platformPostId}`;

async function syncResults(service: SupabaseClient, since: Date): Promise<void> {
  const accounts = (await listAccounts()).filter((account) => isPlatform(account.platform));
  if (!accounts.length) return;
  const ids = accounts.map((account) => account.id).slice(0, 25);
  const rows = (await listMetrics(ids, since, new Date())).filter((row) => row.syncStatus === 'synced' && row.platformPostId);

  const byZernioId = await postsByZernioId(service, rows);
  const strangers = Array.from(new Set(rows.flatMap((row) => row.postId ?? []))).filter((id) => !byZernioId.has(id));
  if (strangers.length) {
    await forEach(strangers, (id) => refreshPost(service, id));
    (await postsByZernioId(service, rows)).forEach((id, zernioId) => byZernioId.set(zernioId, id));
  }

  const unmatched = rows.filter((row) => !(row.postId && byZernioId.has(row.postId)));
  const byPlatformId = await postsByPlatformId(service, unmatched);
  const outside = unmatched.filter((row) => !byPlatformId.has(keyOf(row)));
  for (const batch of chunks(outside)) {
    const { data, error } = await service
      .from('content_posts')
      .upsert(
        batch.map((row) => ({
          outside_key: keyOf(row),
          origin: 'outside',
          status: 'published',
          caption: row.post?.content ?? '',
          platforms: [{ platform: row.platform, accountId: row.accountId, caption: null }],
          published_at: row.publishedAt,
          thumbnail_url: row.post?.thumbnailUrl ?? null,
        })),
        { onConflict: 'outside_key' }
      )
      .select('id, outside_key');
    if (error) throw error;
    for (const post of data ?? []) byPlatformId.set(post.outside_key, post.id);
  }

  const postOf = (row: ZernioMetricRow) => (row.postId && byZernioId.get(row.postId)) || byPlatformId.get(keyOf(row));
  const results = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const postId = postOf(row);
    if (!postId) continue;
    results.set(`${postId}:${row.accountId}`, {
      post_id: postId,
      platform: row.platform,
      account_id: row.accountId,
      status: 'published',
      platform_post_id: row.platformPostId,
      url: row.platformPostUrl,
      published_at: row.publishedAt,
      metrics: row.metrics,
      metrics_synced_at: row.lastSyncedAt,
    });
  }
  for (const batch of chunks(Array.from(results.values()))) {
    const { error } = await service.from('content_post_targets').upsert(batch, { onConflict: 'post_id,account_id' });
    if (error) throw error;
  }

  // Posts made elsewhere have no file here, so they borrow the platform's picture.
  const pictures = new Map(
    rows.flatMap((row) => (row.postId && row.post?.thumbnailUrl ? [[row.postId, row.post.thumbnailUrl]] : []))
  );
  await forEach(Array.from(pictures), async ([zernioId, url]) => {
    const { error } = await service
      .from('content_posts')
      .update({ thumbnail_url: url })
      .eq('zernio_post_id', zernioId)
      .eq('origin', 'zernio');
    if (error) throw error;
  });
}

async function postsByZernioId(service: SupabaseClient, rows: ZernioMetricRow[]): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  for (const batch of chunks(Array.from(new Set(rows.flatMap((row) => row.postId ?? []))))) {
    const { data, error } = await service.from('content_posts').select('id, zernio_post_id').in('zernio_post_id', batch);
    if (error) throw error;
    for (const post of data ?? []) found.set(post.zernio_post_id, post.id);
  }
  return found;
}

async function postsByPlatformId(service: SupabaseClient, rows: ZernioMetricRow[]): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  for (const batch of chunks(rows)) {
    const { data, error } = await service
      .from('content_post_targets')
      .select('post_id, platform, platform_post_id')
      .in(
        'platform_post_id',
        batch.map((row) => row.platformPostId!)
      );
    if (error) throw error;
    for (const target of data ?? []) found.set(`${target.platform}:${target.platform_post_id}`, target.post_id);
  }
  return found;
}

// ---------------------------------------------------------------- failures

/** Emails the admins once about each post that failed in the last three days. */
export async function alertFailures(service: SupabaseClient): Promise<void> {
  const { data, error } = await service
    .from('content_posts')
    .select('id, caption, title, last_error, scheduled_for, approved_at')
    .in('status', ['failed', 'partial'])
    .in('origin', ['app', 'zernio'])
    .is('failure_alerted_at', null);
  if (error) throw error;
  const recent = (data ?? []).filter((post) => Date.parse(post.scheduled_for ?? post.approved_at ?? '') > daysAgo(3).getTime());
  if (!recent.length) return;

  const { data: admins } = await service.from('profiles').select('email').eq('role', 'admin');
  const to = (admins ?? []).map((admin) => admin.email).filter(Boolean);
  if (!to.length) return;
  const app = process.env.NEXT_PUBLIC_APP_URL || 'https://seaofblue.app';

  for (const post of recent) {
    // Whoever sets the time first sends the email, so two requests cannot both send it.
    const mark = (value: string | null) => service.from('content_posts').update({ failure_alerted_at: value }).eq('id', post.id);
    const { data: mine } = await mark(new Date().toISOString()).is('failure_alerted_at', null).select('id').maybeSingle();
    if (!mine) continue;
    const sent = await sendEmail({
      to,
      subject: 'A post did not go out',
      react: createElement(PostFailed, {
        caption: (post.title || post.caption).slice(0, 200),
        problem: post.last_error || 'The platform gave no reason.',
        link: `${app}/sobadmin/content/posts/${post.id}`,
      }),
    });
    if (!sent.success) await mark(null);
  }
}

// ---------------------------------------------------------------- tidying up

/** Drafts that were opened and never written in. The screens hide them until then. */
async function removeBlankDrafts(service: SupabaseClient): Promise<void> {
  const { error } = await service
    .from('content_posts')
    .delete()
    .eq('origin', 'app')
    .eq('status', 'draft')
    .eq('title', '')
    .eq('caption', '')
    .eq('media_ids', '{}')
    .eq('source_ids', '{}')
    .lt('created_at', daysAgo(1).toISOString());
  if (error) throw error;
}

/** Removes the stored files of deleted items. Until that worked, the next sync tries again. */
export async function removeDeletedFiles(service: SupabaseClient): Promise<void> {
  if (!isStorageConfigured()) return;
  const { data, error } = await service
    .from('media_assets')
    .select('id, object_key, thumb_key')
    .eq('status', 'deleted')
    .is('purged_at', null)
    .limit(50);
  if (error) throw error;
  await forEach(data ?? [], async (asset) => {
    await deleteObject(asset.object_key);
    if (asset.thumb_key) await deleteObject(asset.thumb_key);
    const done = await service.from('media_assets').update({ purged_at: new Date().toISOString() }).eq('id', asset.id);
    if (done.error) throw done.error;
  });
}
