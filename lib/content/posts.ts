/**
 * The life of a post: written, reviewed, approved, sent to Zernio once, taken back.
 * Server only.
 *
 * Sending is built so that an approval can never publish twice:
 *  - one conditional update claims the post, so only one request sends it;
 *  - each approval has its own send_key, which Zernio stores with the post, and
 *    every attempt first asks Zernio whether that key already exists;
 *  - the same key is the idempotency key, with the exact body of the first try.
 */
import { randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ContentError, isRuleError } from './access';
import { filesById } from './library';
import {
  OPEN,
  describeForZernio,
  findProblems,
  isEditable,
  platformName,
  type ContentPost,
  type PostContent,
  type PostFile,
  type PostStatus,
} from './post-rules';
import { openObject } from './r2';
import { nameOfPost } from './status';
import {
  ZernioError,
  createPost,
  deletePost,
  findPostByExternalId,
  findRefusals,
  getPost,
  isUsable,
  listAccounts,
  retryPost,
  sendFile,
  type ZernioPost,
} from './zernio';

/** What the screens see. The sending details stay on the server. */
export const POST_COLUMNS = `id, origin, status, version, title, caption, platforms, media_ids, source_ids,
  cover_asset_id, cover_ms, no_client_footage, scheduled_for, review_note, submitted_at, approved_at,
  sending_started_at, zernio_post_id, published_at, thumbnail_url, last_error, created_at,
  targets:content_post_targets(platform, account_id, status, url, published_at, removed_at, error, metrics, metrics_synced_at)`;

const SEND_COLUMNS = `id, status, title, caption, platforms, media_ids, source_ids, cover_asset_id, cover_ms,
  no_client_footage, scheduled_for, approved_at, send_key, send_payload, sending_started_at, last_error`;

interface Outgoing extends PostContent {
  id: string;
  approved_at: string;
  send_key: string;
  send_payload: Record<string, unknown> | null;
  sending_started_at: string;
  last_error: string | null;
}

const LATE_MS = 60 * 60_000;
const ABANDONED_MS = 10 * 60_000;
/** Zernio does not say what a second retry does while the first is starting, so it gets time to start. */
const RETRY_PAUSE_MS = 2 * 60_000;
const CHANGED = 'Someone else changed this post. Reload the page to see their version.';

export async function findPost(service: SupabaseClient, id: string): Promise<ContentPost> {
  const { data, error } = await service.from('content_posts').select(POST_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new ContentError('This post no longer exists', 404);
  return data as unknown as ContentPost;
}

/** Changes an open post only if it is still the version the person had on screen. */
async function changeOpen(
  service: SupabaseClient,
  id: string,
  version: number,
  change: Record<string, unknown>,
  columns = POST_COLUMNS
) {
  const { data, error } = await service
    .from('content_posts')
    .update(change)
    .eq('id', id)
    .eq('origin', 'app')
    .eq('version', version)
    .is('zernio_post_id', null)
    .in('status', OPEN)
    .select(columns)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ContentError(CHANGED, 409);
  return data;
}

// ---------------------------------------------------------------- writing

async function requireFiles(service: SupabaseClient, content: PostContent) {
  const ids = [...content.media_ids, ...content.source_ids, content.cover_asset_id];
  const files = await filesById(service, ids);
  if (ids.some((id) => id && !files.has(id))) {
    throw new ContentError('A file of this post is no longer in the library. Remove it and save again.');
  }
}

export async function createDraft(service: SupabaseClient, actorId: string, content: PostContent): Promise<ContentPost> {
  await requireFiles(service, content);
  const { data, error } = await service
    .from('content_posts')
    .insert({ ...content, created_by: actorId })
    .select(POST_COLUMNS)
    .single();
  if (error) throw error;
  return data as unknown as ContentPost;
}

export async function saveDraft(
  service: SupabaseClient,
  post: ContentPost,
  version: number,
  content: PostContent
): Promise<ContentPost> {
  await requireFiles(service, content);
  const waiting = post.status === 'in_review' || post.status === 'changes_requested';
  const saved = await changeOpen(service, post.id, version, {
    ...content,
    version: version + 1,
    status: waiting ? post.status : 'draft',
    last_error: null,
  });
  return saved as unknown as ContentPost;
}

/**
 * A fresh draft with the same content, minus files that were deleted since. The
 * time and the word about its footage have to be given again.
 */
export async function duplicate(service: SupabaseClient, actorId: string, post: ContentPost): Promise<ContentPost> {
  if (post.origin !== 'app') throw new ContentError('Only posts made in this app can be copied');
  const files = await filesById(service, [...post.media_ids, ...post.source_ids, post.cover_asset_id]);
  return createDraft(service, actorId, {
    title: post.title,
    caption: post.caption,
    platforms: post.platforms,
    media_ids: post.media_ids.filter((id) => files.has(id)),
    source_ids: post.source_ids.filter((id) => files.has(id)),
    cover_asset_id: post.cover_asset_id && files.has(post.cover_asset_id) ? post.cover_asset_id : null,
    cover_ms: post.cover_ms,
    no_client_footage: false,
    scheduled_for: null,
  });
}

export const submitForReview = (service: SupabaseClient, actorId: string, id: string, version: number) =>
  changeOpen(service, id, version, {
    status: 'in_review',
    submitted_by: actorId,
    submitted_at: new Date().toISOString(),
    review_note: null,
  });

export const requestChanges = (service: SupabaseClient, id: string, version: number, note: string) =>
  changeOpen(service, id, version, { status: 'changes_requested', review_note: note });

/** Only a post that never left the app can be deleted here. */
export async function deleteDraft(service: SupabaseClient, id: string): Promise<void> {
  const { data, error } = await service
    .from('content_posts')
    .delete()
    .eq('id', id)
    .eq('origin', 'app')
    .is('zernio_post_id', null)
    .in('status', OPEN)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ContentError('Take the post back before deleting it', 409);
}

// ---------------------------------------------------------------- approving and sending

/** Approves exactly the version on screen and sends it. The sending may end in an error on the post. */
export async function approvePost(
  service: SupabaseClient,
  actorId: string,
  id: string,
  version: number,
  confirmedTikTok: boolean
): Promise<void> {
  const post = await findPost(service, id);
  if (!isEditable(post) || post.version !== version) throw new ContentError(CHANGED, 409);

  const files = await filesById(service, [...post.media_ids, ...post.source_ids, post.cover_asset_id]);
  const problems = findProblems(post, files);
  const accounts = new Map((await listAccounts()).map((account) => [account.id, account]));
  for (const { platform, accountId } of post.platforms) {
    const account = accounts.get(accountId);
    if (!account || !isUsable(account)) {
      problems.push(`${platformName(platform)} is not connected in Zernio.`);
    }
  }
  if (post.platforms.some(({ platform }) => platform === 'tiktok') && !confirmedTikTok) {
    problems.push('Confirm the TikTok terms first.');
  }
  if (problems.length) throw new ContentError('This post is not ready yet', 422, problems);

  const now = new Date().toISOString();
  const claimed = await changeOpen(
    service,
    id,
    version,
    {
      status: 'sending',
      approved_by: actorId,
      approved_at: now,
      send_key: randomUUID(),
      send_payload: null,
      sending_started_at: now,
      review_note: null,
      last_error: null,
      // The approver is looking at the result, so a failure now needs no email.
      failure_alerted_at: now,
    },
    SEND_COLUMNS
  );
  await deliver(service, claimed as unknown as Outgoing);
}

/** Copies the files and describes the post. Stored, so that a retry repeats it word for word. */
async function prepare(service: SupabaseClient, post: Outgoing): Promise<Record<string, unknown>> {
  if (post.send_payload) return post.send_payload;

  const files = await filesById(service, [...post.media_ids, post.cover_asset_id]);
  const { data, error } = await service.from('media_assets').select('id, object_key').in('id', Array.from(files.keys()));
  if (error) throw error;
  const keys = new Map((data ?? []).map((row) => [row.id as string, row.object_key as string]));

  const send = (file: PostFile) =>
    sendFile({
      filename: file.original_filename,
      contentType: file.content_type,
      size: Number(file.size_bytes),
      open: () => openObject(keys.get(file.id)!),
    }).catch((problem) => {
      if (problem?.name !== 'NoSuchKey') throw problem;
      throw new ContentError(`${file.original_filename} is missing from file storage`);
    });
  const find = (id: string) => {
    const file = files.get(id);
    if (!file) throw new ContentError('A file of this post is no longer in the library');
    return file;
  };

  const media: { file: PostFile; url: string }[] = [];
  for (const id of post.media_ids) media.push({ file: find(id), url: await send(find(id)) });
  const cover = post.cover_asset_id ? await send(find(post.cover_asset_id)) : null;

  // The database reorders the fields, so send what it stored: a retry then sends the same bytes.
  const stored = await updateOutgoing(service, post, {
    send_payload: describeForZernio(post, media, cover, post.send_key),
  });
  return stored.send_payload!;
}

/** Changes the post only while this same approval is still being sent. */
async function updateOutgoing(service: SupabaseClient, post: Outgoing, change: Record<string, unknown>): Promise<Outgoing> {
  const { data, error } = await service
    .from('content_posts')
    .update(change)
    .eq('id', post.id)
    .eq('send_key', post.send_key)
    .eq('status', 'sending')
    .select(SEND_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ContentError('This post is no longer being sent', 409);
  return data as unknown as Outgoing;
}

async function createOnce(service: SupabaseClient, post: Outgoing): Promise<ZernioPost> {
  const existing = await findPostByExternalId(post.send_key);
  if (existing) return existing;

  // Better not at all than hours late.
  const due = Date.parse(post.scheduled_for ?? post.approved_at);
  if (Date.now() - due > LATE_MS) {
    throw new ContentError('The posting time passed before this could be sent. Choose a new time and approve it again.');
  }

  const payload = await prepare(service, post);
  const refusals = await findRefusals(payload);
  if (refusals.length) throw new ContentError(refusals.join(' '));

  // Files and permission are checked once more, by the database, right before it leaves.
  await updateOutgoing(service, post, { sending_started_at: new Date().toISOString() });
  try {
    return await createPost(payload, post.send_key);
  } catch (error) {
    const twin = error instanceof ZernioError && error.code === 'duplicate_content' && error.details.existingPostId;
    if (twin) {
      const other = await getPost(String(twin));
      if (other.externalId === post.send_key) return other;
      throw new ContentError('The same caption and files were already posted in the last 24 hours.');
    }
    throw error;
  }
}

/** Sends a post this request has claimed, and records how it went on the post itself. */
async function deliver(service: SupabaseClient, post: Outgoing): Promise<void> {
  try {
    await applyZernioPost(service, await createOnce(service, post));
  } catch (error) {
    const final = error instanceof ContentError || isRuleError(error) || (error instanceof ZernioError && !error.uncertain);
    if (!final) console.error('Sending a post was interrupted', error);
    const message = final || error instanceof ZernioError ? (error as Error).message : 'The sending was interrupted';
    const { error: unsaved } = await service
      .from('content_posts')
      .update(final ? { status: 'failed', last_error: message } : { last_error: message })
      .eq('id', post.id)
      .eq('send_key', post.send_key)
      .eq('status', 'sending');
    if (unsaved) throw unsaved;
  }
  // A permission withdrawn while the files were on their way has not stopped this post yet.
  await stopRefused(service).catch((problem) => console.error('The next sync stops a post', problem));
}

/**
 * Picks up posts whose sending was cut off, for example because the server
 * stopped halfway. With an id, a cut-off that is already known need not wait.
 */
export async function resumeSending(service: SupabaseClient, id?: string): Promise<void> {
  let query = service.from('content_posts').select(SEND_COLUMNS).eq('status', 'sending').limit(10);
  if (id) query = query.eq('id', id);
  const { data, error } = await query;
  if (error) throw error;

  for (const post of (data ?? []) as unknown as Outgoing[]) {
    const abandoned = Date.now() - Date.parse(post.sending_started_at) > ABANDONED_MS;
    if (!abandoned && !(id && post.last_error)) continue;

    const claim = await service
      .from('content_posts')
      .update({ sending_started_at: new Date().toISOString(), last_error: null, failure_alerted_at: null })
      .eq('id', post.id)
      .eq('status', 'sending')
      .eq('sending_started_at', post.sending_started_at)
      .select(SEND_COLUMNS)
      .maybeSingle();

    if (claim.error && isRuleError(claim.error)) {
      // No longer allowed out. The first try may have reached Zernio: cancel it there, unless it is out already.
      const sent = await findPostByExternalId(post.send_key);
      if (sent && sent.status !== 'scheduled') {
        await applyZernioPost(service, sent);
      } else {
        if (sent) await deletePost(sent.id);
        await updateOutgoing(service, post, {
          status: 'failed',
          last_error: claim.error.message,
          failure_alerted_at: null,
        });
      }
    } else if (claim.error) {
      throw claim.error;
    } else if (claim.data) {
      await deliver(service, claim.data as unknown as Outgoing);
    }
  }
}

// ---------------------------------------------------------------- after sending

const REMOTE_STATUS: Record<string, PostStatus> = {
  scheduled: 'scheduled',
  publishing: 'publishing',
  published: 'published',
  partial: 'partial',
  failed: 'failed',
  cancelled: 'cancelled',
};

/**
 * Brings our copy of a post in line with Zernio's. Posts scheduled directly in
 * Zernio get a row of their own; drafts there are left alone.
 */
export async function applyZernioPost(service: SupabaseClient, remote: ZernioPost): Promise<void> {
  const columns = 'id, origin';
  const found = await service.from('content_posts').select(columns).eq('zernio_post_id', remote.id).maybeSingle();
  if (found.error) throw found.error;
  let local = found.data;
  if (!local && remote.externalId && /^[0-9a-f-]{36}$/.test(remote.externalId)) {
    const ours = await service.from('content_posts').select(columns).eq('send_key', remote.externalId).maybeSingle();
    if (ours.error) throw ours.error;
    local = ours.data;
  }
  const status = REMOTE_STATUS[remote.status];
  if (!local && !status) return;

  const errors = remote.platforms
    .filter((leg) => leg.status === 'failed' && leg.error)
    .map((leg) => `${platformName(leg.platform)}: ${leg.error!.message}`);
  const published = remote.platforms.flatMap((leg) => leg.publishedAt ?? []).sort();
  const shared = {
    status: status ?? 'cancelled',
    zernio_post_id: remote.id,
    scheduled_for: remote.scheduledFor,
    published_at: published[0] ?? null,
    last_error: errors.join(' ') || (status ? null : 'It was turned into a draft in Zernio'),
    synced_at: new Date().toISOString(),
    // While all is well, a later failure deserves its own email.
    ...(status === 'failed' || status === 'partial' ? {} : { failure_alerted_at: null }),
  };
  const theirs = {
    title: remote.title ?? '',
    caption: remote.content ?? '',
    platforms: remote.platforms.map(({ platform, accountId }) => ({ platform, accountId, caption: null })),
  };

  let id: string;
  if (local) {
    const change = local.origin === 'app' ? shared : { ...shared, ...theirs };
    const { error } = await service.from('content_posts').update(change).eq('id', local.id);
    if (error) throw error;
    id = local.id;
  } else {
    const { data, error } = await service
      .from('content_posts')
      .upsert({ ...shared, ...theirs, origin: 'zernio' }, { onConflict: 'zernio_post_id' })
      .select('id')
      .single();
    if (error) throw error;
    id = data.id;
  }

  if (remote.platforms.length) {
    const { error } = await service.from('content_post_targets').upsert(
      remote.platforms.map((leg) => ({
        post_id: id,
        platform: leg.platform,
        account_id: leg.accountId,
        status: leg.status,
        platform_post_id: leg.platformPostId,
        url: leg.platformPostUrl,
        published_at: leg.publishedAt,
        removed_at: leg.removedFromPlatformAt ?? null,
        error: leg.error?.message ?? null,
      })),
      { onConflict: 'post_id,account_id' }
    );
    if (error) throw error;
  }
  const accounts = remote.platforms.map((leg) => leg.accountId);
  const gone = service.from('content_post_targets').delete().eq('post_id', id);
  const { error } = await (accounts.length ? gone.not('account_id', 'in', `(${accounts.join(',')})`) : gone);
  if (error) throw error;

  // The results import may have met this post on the platform before Zernio knew its id there.
  const keys = remote.platforms.flatMap((leg) => (leg.platformPostId ? [`${leg.platform}:${leg.platformPostId}`] : []));
  if (keys.length) {
    const { error: twins } = await service.from('content_posts').delete().in('outside_key', keys);
    if (twins) throw twins;
  }
}

/** Re-reads one post from Zernio, and notices when it was deleted there. */
export async function refreshPost(service: SupabaseClient, zernioPostId: string): Promise<void> {
  let remote: ZernioPost;
  try {
    remote = await getPost(zernioPostId);
  } catch (error) {
    if (error instanceof ZernioError && error.status === 404) return forgetZernioPost(service, zernioPostId);
    throw error;
  }
  await applyZernioPost(service, remote);
}

/** Deleted in Zernio before it went out: ours can be edited again, one made in Zernio disappears. */
async function forgetZernioPost(service: SupabaseClient, zernioPostId: string): Promise<void> {
  const unsent = ['scheduled', 'publishing', 'failed', 'cancelled'];
  const { error: removing } = await service
    .from('content_posts')
    .delete()
    .eq('zernio_post_id', zernioPostId)
    .eq('origin', 'zernio')
    .in('status', unsent);
  if (removing) throw removing;
  const { data: ours, error } = await service
    .from('content_posts')
    .update({ status: 'cancelled', zernio_post_id: null, last_error: 'It was deleted in Zernio' })
    .eq('zernio_post_id', zernioPostId)
    .in('status', unsent)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (ours) await clearTargets(service, ours.id);
}

async function clearTargets(service: SupabaseClient, postId: string): Promise<void> {
  const { error } = await service.from('content_post_targets').delete().eq('post_id', postId);
  if (error) throw error;
}

/** YouTube gets its file 15 minutes early and then publishes whatever happens here. */
const leadMinutes = (post: Pick<PostContent, 'platforms'>) =>
  post.platforms.some(({ platform }) => platform === 'youtube') ? 20 : 2;

/**
 * Removes the post from Zernio. It becomes a draft again and needs a new approval;
 * with a `reason`, it counts as failed, so that someone hears about it.
 */
export async function takeBack(service: SupabaseClient, post: ContentPost, reason?: string): Promise<void> {
  if (post.origin !== 'app' || !post.zernio_post_id || !['scheduled', 'failed', 'cancelled'].includes(post.status)) {
    throw new ContentError('Only a post that has not gone out can be taken back', 409);
  }
  const lead = leadMinutes(post);
  // Without a time, it goes out right now.
  const due = Date.parse(post.scheduled_for ?? '') || 0;
  if (post.status === 'scheduled' && due - Date.now() < lead * 60_000) {
    throw new ContentError(`It is less than ${lead} minutes from going out, too late to take it back.`, 409);
  }
  try {
    await deletePost(post.zernio_post_id);
  } catch (error) {
    await refreshPost(service, post.zernio_post_id).catch(() => {});
    throw error;
  }
  const { error } = await service
    .from('content_posts')
    .update({
      status: reason ? 'failed' : 'draft',
      version: post.version + 1,
      zernio_post_id: null,
      send_key: null,
      send_payload: null,
      approved_by: null,
      approved_at: null,
      sending_started_at: null,
      last_error: reason ?? null,
    })
    .eq('id', post.id)
    .eq('version', post.version)
    // Zernio may have reported the deletion already, which marks the post as cancelled.
    .in('status', ['scheduled', 'failed', 'cancelled']);
  if (error) throw error;
  await clearTargets(service, post.id);
}

/**
 * Takes back scheduled posts whose footage may not be used any more. Withdrawing a
 * permission does this at once. What it could not reach is stopped here: Zernio was
 * down, the server stopped halfway, or the post was just being sent.
 */
export async function stopRefused(service: SupabaseClient): Promise<void> {
  const { data, error } = await service.rpc('posts_to_stop');
  if (error) throw error;
  const failures: string[] = [];
  for (const { id, reason } of (data ?? []) as { id: string; reason: string }[]) {
    const post = await findPost(service, id);
    await takeBack(service, post, reason).catch((problem: Error) =>
      failures.push(`${reason}, but "${nameOfPost(post)}" could not be taken back: ${problem.message}`)
    );
  }
  if (failures.length) throw new Error(failures.join(' '));
}

/** Tries again: the platforms that failed, or a sending that was cut off. */
export async function tryAgain(service: SupabaseClient, post: ContentPost): Promise<void> {
  if (post.status === 'sending') return resumeSending(service, post.id);
  if (!post.zernio_post_id || !['failed', 'partial'].includes(post.status)) {
    throw new ContentError('Nothing failed on this post', 409);
  }
  // Claims the retry, and has the database check the footage again.
  const { data, error } = await service
    .from('content_posts')
    // Another failure after this is news again.
    .update({ sending_started_at: new Date().toISOString(), failure_alerted_at: null })
    .eq('id', post.id)
    .eq('zernio_post_id', post.zernio_post_id)
    .in('status', ['failed', 'partial'])
    .or(`sending_started_at.is.null,sending_started_at.lt.${new Date(Date.now() - RETRY_PAUSE_MS).toISOString()}`)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ContentError('This post was sent a moment ago. Look again in two minutes.', 409);
  await retryPost(post.zernio_post_id);
  await refreshPost(service, post.zernio_post_id);
}
