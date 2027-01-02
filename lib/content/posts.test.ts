import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => import('./testing/server'));
vi.mock('@/lib/content/r2', () => import('./testing/storage'));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: { to: string[]; subject: string }) => ({ success: true })));
vi.mock('@/lib/resend', () => ({ sendEmail }));
// No waiting between tries: the tests only care that they happen.
vi.mock('timers/promises', () => ({ setTimeout: async () => {} }));

import { POST as createPost } from '@/app/api/content/posts/route';
import { DELETE as deletePost, GET as readPost, PATCH as savePost } from '@/app/api/content/posts/[id]/route';
import { POST as act } from '@/app/api/content/posts/[id]/actions/route';
import { DELETE as deleteFile, PATCH as changeFile } from '@/app/api/content/assets/[id]/route';
import { PUT as setConsent } from '@/app/api/content/jobs/[id]/consent/route';
import { POST as webhook } from '@/app/api/webhooks/zernio/route';
import { GET as cron } from '@/app/api/cron/content-sync/route';
import type { PostContent } from './post-rules';
import { approvePost, refreshPost, resumeSending } from './posts';
import { alertFailures } from './sync';
import { connectWebhook } from './zernio';
import { FakeZernio } from './testing/fake-zernio';
import { JOBS, PEOPLE, call, resetScene, signIn, testDatabase } from './testing/server';
import { objects, resetStorage } from './testing/storage';

const zernio = new FakeZernio();
const sql: Awaited<ReturnType<typeof testDatabase>>['sql'] = async (...args) => (await testDatabase()).sql(...args);

beforeAll(async () => {
  process.env.ZERNIO_API_URL = await zernio.start();
  process.env.ZERNIO_API_KEY = 'test-key';
  process.env.CRON_SECRET = 'cron-secret';
});
afterAll(() => zernio.stop());
beforeEach(async () => {
  await resetScene();
  resetStorage();
  zernio.reset();
  sendEmail.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

interface FileOptions {
  job?: string | null;
  kind?: 'video' | 'image';
  type?: string;
  seconds?: number | null;
}

/** A finished upload. Returns its id. */
async function addFile({ job = null, kind = 'video', type, seconds = 20 }: FileOptions = {}): Promise<string> {
  const bytes = Buffer.from(`file ${Math.random()}`);
  const key = `originals/${Math.random()}`;
  objects.set(key, bytes);
  const [row] = await sql(
    `insert into media_assets (object_key, original_filename, content_type, kind, size_bytes, fingerprint, status,
       upload_id, part_size, job_id, duration_ms, width, height, stage)
     values ($1, $2, $3, $4, $5, $6, 'ready', 'u', 5242880, $7, $8, 1080, 1920, 'final') returning id`,
    [
      key,
      kind === 'video' ? 'cut.mp4' : 'photo.jpg',
      type ?? (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
      kind,
      bytes.length,
      'a'.repeat(64),
      job,
      kind === 'video' && seconds ? seconds * 1000 : null,
    ]
  );
  return row.id;
}

const instagram = { platform: 'instagram' as const, accountId: 'acc-instagram', caption: null };
const everywhere: PostContent['platforms'] = [
  instagram,
  { platform: 'facebook', accountId: 'acc-facebook', caption: null },
  {
    platform: 'tiktok',
    accountId: 'acc-tiktok',
    caption: 'Short one',
    tiktok: { comments: true, duets: false, stitches: true, ownBrand: true },
  },
  { platform: 'youtube', accountId: 'acc-youtube', caption: null },
];

async function draft(change: Partial<PostContent> = {}) {
  const content: PostContent = {
    title: 'Oven rescue',
    caption: 'Before and after',
    platforms: [instagram],
    media_ids: change.media_ids ?? [await addFile({ job: JOBS.allowed })],
    source_ids: [],
    cover_asset_id: null,
    cover_ms: null,
    no_client_footage: false,
    scheduled_for: inHours(48),
    ...change,
  };
  const { post, ...rest } = await call(createPost, { body: content });
  if (!post) throw new Error(JSON.stringify(rest));
  return { id: post.id as string, version: post.version as number, content };
}

const approve = (post: { id: string; version: number }, extra = {}) =>
  call(act, { id: post.id, body: { action: 'approve', version: post.version, confirmedTikTok: true, ...extra } });
const doIt = (id: string, action: string) => call(act, { id, body: { action } });
const stored = async (id: string) => (await sql('select * from content_posts where id = $1', [id]))[0];
const created = () => zernio.count('POST /posts');

describe('approving a post', () => {
  it('sends the files and exactly one post, as written', async () => {
    const media = await addFile({ job: JOBS.allowed });
    const cover = await addFile({ job: JOBS.allowed, kind: 'image' });
    const post = await draft({ platforms: everywhere, media_ids: [media], cover_asset_id: cover });
    const answer = await approve(post);

    expect(answer).toMatchObject({ status: 200, post: { status: 'scheduled', last_error: null } });
    expect(zernio.posts).toHaveLength(1);
    const [remote] = zernio.posts;
    expect(remote.externalId).toBe((await stored(post.id)).send_key);
    expect(Date.parse(remote.scheduledFor)).toBe(Date.parse(post.content.scheduled_for!));
    expect(remote.content).toBe('Before and after');
    const sentFile = zernio.uploads.get(remote.mediaItems[0].url.split('/').pop())!;
    const [{ object_key }] = await sql('select object_key from media_assets where id = $1', [media]);
    expect(sentFile.size).toBe(objects.get(object_key)!.length);

    const options = Object.fromEntries(remote.platforms.map((leg: any) => [leg.platform, leg.platformOptions]));
    const coverUrl = options.instagram.thumbnailUrl;
    expect(coverUrl).toMatch(/\/files\//);
    expect(options).toEqual({
      instagram: { shareToFeed: true, thumbnailUrl: coverUrl },
      facebook: { contentType: 'reel', title: 'Oven rescue' },
      tiktok: {
        privacyLevel: 'PUBLIC_TO_EVERYONE',
        allowComment: true,
        allowDuet: false,
        allowStitch: true,
        commercialContentType: 'brand_organic',
        contentPreviewConfirmed: true,
        expressConsentGiven: true,
        thumbnailUrl: coverUrl,
      },
      youtube: { title: 'Oven rescue', visibility: 'public', madeForKids: false, thumbnailUrl: coverUrl },
    });
    expect(remote.platforms.find((leg: any) => leg.platform === 'tiktok').customContent).toBe('Short one');
  });

  it('publishes at once when no time is set', async () => {
    const post = await draft({ scheduled_for: null });
    expect((await approve(post)).post.status).toBe('publishing');
  });

  it('is for admins only, like writing', async () => {
    const post = await draft();
    for (const person of ['rep', 'cleaner', 'shopper'] as const) {
      signIn(person);
      expect((await approve(post)).status).toBe(403);
      expect((await call(createPost, { body: post.content })).status).toBe(403);
      expect((await call(savePost, { method: 'PATCH', id: post.id, body: post })).status).toBe(403);
      expect((await call(deletePost, { method: 'DELETE', id: post.id })).status).toBe(403);
    }
    signIn(null);
    expect((await approve(post)).status).toBe(401);
    signIn('rep');
    expect((await call(readPost, { id: post.id })).post.caption).toBe('Before and after');
    expect(created()).toBe(0);
  });

  it('approves the version on screen, not a later edit', async () => {
    const post = await draft();
    signIn('second');
    const edited = await call(savePost, {
      method: 'PATCH',
      id: post.id,
      body: { version: 1, content: { ...post.content, caption: 'Changed meanwhile' } },
    });
    expect(edited.post).toMatchObject({ version: 2, caption: 'Changed meanwhile' });
    signIn('boss');
    expect((await approve(post)).status).toBe(409);
    expect((await call(savePost, { method: 'PATCH', id: post.id, body: post })).status).toBe(409);
    expect(created()).toBe(0);
  });

  it('sends once when two people approve at the same moment', async () => {
    const post = await draft();
    const { service } = await testDatabase();
    const both = [PEOPLE.boss.id, PEOPLE.second.id].map((id) => approvePost(service, id, post.id, 1, true));
    const results = (await Promise.allSettled(both)).map((result) => result.status);
    expect(results.sort()).toEqual(['fulfilled', 'rejected']);
    expect(zernio.posts).toHaveLength(1);
  });

  it('lists every problem and sends nothing', async () => {
    const post = await draft({ platforms: everywhere, title: '', scheduled_for: inHours(-1) });
    const answer = await approve(post, { confirmedTikTok: false });
    expect(answer.status).toBe(422);
    expect(answer.problems).toEqual([
      'YouTube needs a title.',
      'The posting time has passed or is too close. Choose a later one.',
      'Confirm the TikTok terms first.',
    ]);
    zernio.accounts[0].status = 'disconnected';
    expect((await approve(await draft())).problems).toEqual(['Instagram is not connected in Zernio.']);
    expect(created()).toBe(0);
  });

  it('keeps Zernio’s own refusals and creates nothing', async () => {
    zernio.refusals = ['The video is too wide.'];
    const post = await draft();
    expect((await approve(post)).post).toMatchObject({ status: 'failed', last_error: 'The video is too wide.' });
    expect(created()).toBe(0);
    // Fix it and approve again.
    zernio.refusals = [];
    expect((await approve(post)).post.status).toBe('scheduled');
  });
});

describe('when the connection to Zernio fails', () => {
  it('does not post twice when the answer gets lost', async () => {
    zernio.trouble('POST /posts', 'lost');
    const answer = await approve(await draft());
    expect(answer.post.status).toBe('scheduled');
    expect(created()).toBe(2);
    expect(zernio.posts).toHaveLength(1);
  });

  it('finds the post again when every answer got lost', async () => {
    zernio.trouble('POST /posts', 'lost', 3);
    const post = await draft();
    expect((await approve(post)).post).toMatchObject({ status: 'sending', last_error: 'Zernio did not answer' });
    expect(zernio.posts).toHaveLength(1);

    expect((await doIt(post.id, 'try_again')).post).toMatchObject({ status: 'scheduled', last_error: null });
    expect(created()).toBe(3);
    expect(zernio.posts).toHaveLength(1);
  });

  it('repeats the same request byte for byte, so that the key alone prevents a second post', async () => {
    const post = await draft({ platforms: everywhere });
    zernio.trouble('POST /posts', 'lost', 3);
    await approve(post);
    // Created, but not in Zernio's list yet: the search for it finds nothing.
    const [hidden] = zernio.posts.splice(0);
    expect((await doIt(post.id, 'try_again')).post.status).toBe('scheduled');
    expect((await stored(post.id)).zernio_post_id).toBe(hidden.id);
    expect(zernio.posts).toHaveLength(0);
    // The file went over once: the stored request was reused.
    expect(zernio.count('POST /media/uploads')).toBe(1);
  });

  it('sends after an outage of Zernio', async () => {
    zernio.trouble('POST /posts', 503, 3);
    const post = await draft();
    expect((await approve(post)).post).toMatchObject({ status: 'sending', last_error: 'Something went wrong' });
    expect(zernio.posts).toHaveLength(0);
    expect((await doIt(post.id, 'try_again')).post.status).toBe('scheduled');
  });

  it('picks up a sending that the server never finished', async () => {
    const post = await draft();
    zernio.trouble('POST /media/uploads', 'lost', 10);
    await approve(post);
    zernio.trouble('POST /media/uploads', 'lost', 0);
    await sql(`update content_posts set last_error = null where id = $1`, [post.id]);
    const { service } = await testDatabase();

    // Still inside the time a slow transfer may take: left alone.
    await resumeSending(service);
    expect((await stored(post.id)).status).toBe('sending');
    expect(zernio.posts).toHaveLength(0);

    zernio.reset();
    await sql(`update content_posts set sending_started_at = now() - interval '11 minutes' where id = $1`, [post.id]);
    await Promise.all([resumeSending(service), resumeSending(service)]);
    expect((await stored(post.id)).status).toBe('scheduled');
    expect(zernio.posts).toHaveLength(1);
    expect(zernio.count('POST /media/uploads')).toBe(1);
  });

  it('gives up rather than posting hours late', async () => {
    zernio.trouble('POST /posts', 503, 3);
    const post = await draft();
    await approve(post);
    await sql(`update content_posts set scheduled_for = now() - interval '61 minutes' where id = $1`, [post.id]);
    const answer = await doIt(post.id, 'try_again');
    expect(answer.post.status).toBe('failed');
    expect(answer.post.last_error).toMatch(/posting time passed/);
    expect(zernio.posts).toHaveLength(0);
  });

  it('does not mistake an older identical post for this one', async () => {
    await approve(await draft());
    const copy = await draft();
    expect((await approve(copy)).post).toMatchObject({
      status: 'failed',
      last_error: 'The same caption and files were already posted in the last 24 hours.',
    });
    expect(zernio.posts).toHaveLength(1);
  });
});

describe('client permission', () => {
  it('blocks footage of a job whose client has not agreed', async () => {
    const final = await addFile({ job: JOBS.allowed });
    const clip = await addFile({ job: JOBS.silent });
    const answer = await approve(await draft({ media_ids: [final], source_ids: [clip], no_client_footage: true }));
    expect(answer.problems).toEqual(['No client permission for SOB-2.']);
    await call(setConsent, { method: 'PUT', id: JOBS.silent, body: { allowed: true, note: 'By text, Jan 2' } });
    expect((await approve(await draft({ media_ids: [final], source_ids: [clip] }))).post.status).toBe('scheduled');
  });

  it('asks about footage without a job', async () => {
    const final = await addFile();
    const unclear = 'Some footage is not linked to a job. Link it, or confirm it shows no client’s property.';
    expect((await approve(await draft({ media_ids: [final] }))).problems).toEqual([unclear]);
    expect((await approve(await draft({ media_ids: [final], no_client_footage: true }))).post.status).toBe('scheduled');
    // A finished cut needs no job of its own when its clips say where it comes from.
    zernio.reset();
    const clip = await addFile({ job: JOBS.allowed });
    expect((await approve(await draft({ media_ids: [final], source_ids: [clip] }))).post.status).toBe('scheduled');
    // A cover is footage too.
    const cover = await addFile({ kind: 'image' });
    expect(
      (await approve(await draft({ media_ids: [final], source_ids: [clip], cover_asset_id: cover }))).problems
    ).toEqual([unclear]);
  });

  it('takes scheduled posts back when permission is withdrawn', async () => {
    const shared = await addFile({ job: JOBS.allowed });
    const post = await draft({ media_ids: [shared] });
    await approve(post);
    const answer = await call(setConsent, { method: 'PUT', id: JOBS.allowed, body: { allowed: false } });
    expect(answer).toMatchObject({ status: 200, takenBack: ['Oven rescue'], notStopped: [], alreadyOut: [] });
    expect(zernio.posts).toHaveLength(0);
    expect(await stored(post.id)).toMatchObject({ status: 'draft', zernio_post_id: null, send_key: null, version: 2 });
    expect((await approve({ id: post.id, version: 2 })).problems).toEqual(['No client permission for SOB-1.']);
  });

  it('names the posts that are already public', async () => {
    const post = await draft();
    await approve(post);
    zernio.publish(zernio.posts[0].id);
    await cronRun();
    const answer = await call(setConsent, { method: 'PUT', id: JOBS.allowed, body: { allowed: false } });
    expect(answer).toMatchObject({ takenBack: [], alreadyOut: ['Oven rescue'] });
  });

  it('stops a sending that is resumed after permission was withdrawn', async () => {
    zernio.trouble('POST /posts', 'lost', 3);
    const post = await draft();
    await approve(post);
    expect(zernio.posts).toHaveLength(1);
    const answer = await call(setConsent, { method: 'PUT', id: JOBS.allowed, body: { allowed: false } });
    expect(answer.notStopped).toHaveLength(1);
    await doIt(post.id, 'try_again');
    expect(await stored(post.id)).toMatchObject({ status: 'failed', last_error: 'No client permission for SOB-1' });
    expect(zernio.posts).toHaveLength(0);
  });

  it('does not let a failed platform go again without permission', async () => {
    const post = await draft({ platforms: everywhere });
    await approve(post);
    zernio.publish(zernio.posts[0].id, ['tiktok']);
    await cronRun();
    await call(setConsent, { method: 'PUT', id: JOBS.allowed, body: { allowed: false } });
    const answer = await doIt(post.id, 'try_again');
    expect(answer).toMatchObject({ status: 422, error: 'No client permission for SOB-1.' });
    expect(zernio.log.some((entry) => entry.endsWith('/retries'))).toBe(false);
  });

  it('is recorded by admins only', async () => {
    signIn('rep');
    const answer = await call(setConsent, { method: 'PUT', id: JOBS.silent, body: { allowed: true } });
    expect(answer.status).toBe(403);
  });

  it('keeps the job link fixed while a post is on its way', async () => {
    const media = await addFile({ job: JOBS.allowed });
    await approve(await draft({ media_ids: [media] }));
    const change = () => call(changeFile, { method: 'PATCH', id: media, body: { jobId: JOBS.silent } });
    expect((await change()).status).toBe(409);
  });
});

describe('the database, whatever the app does', () => {
  const change = async (id: string, set: string) =>
    sql(`update content_posts set ${set} where id = $1`, [id]).then(
      () => 'allowed',
      (error) => error.message
    );
  const approval = `status = 'sending', approved_by = created_by, approved_at = now(), send_key = gen_random_uuid(),
    sending_started_at = now()`;

  it('never lets a post out without an approval', async () => {
    const { id } = await draft();
    for (const status of ['scheduled', 'publishing', 'published', 'partial']) {
      expect(await change(id, `status = '${status}'`)).toBe('This post was never approved');
    }
    expect(await change(id, `status = 'sending'`)).toBe('This post is not approved');
    await expect(sql(`insert into content_posts (status) values ('scheduled')`)).rejects.toThrow('starts as a draft');
  });

  it('checks permission and files itself', async () => {
    const silent = await draft({ media_ids: [await addFile({ job: JOBS.silent })] });
    expect(await change(silent.id, approval)).toBe('No client permission for SOB-2');
    const unlinked = await draft({ media_ids: [await addFile()] });
    expect(await change(unlinked.id, approval)).toBe('Some footage is not linked to a job');
    const empty = await draft({ media_ids: [] });
    expect(await change(empty.id, approval)).toBe('A file of this post is missing');
  });

  it('keeps an approved post as it was approved', async () => {
    const post = await draft();
    await approve(post);
    for (const set of [`caption = 'x'`, `title = 'x'`, `media_ids = '{}'`, `platforms = '[]'`, `cover_ms = 5`]) {
      expect(await change(post.id, set)).toBe('Take the post back before changing it');
    }
    const edit = await call(savePost, { method: 'PATCH', id: post.id, body: post });
    expect(edit).toMatchObject({ status: 409, error: 'Take the post back before changing it' });
  });

  it('keeps the files of a post that has not gone out', async () => {
    const media = await addFile({ job: JOBS.allowed });
    const post = await draft({ media_ids: [media] });
    const remove = () => call(deleteFile, { method: 'DELETE', id: media });
    expect(await remove()).toMatchObject({ status: 422, error: 'A post that has not gone out still uses this file' });
    await approve(post);
    expect((await remove()).status).toBe(200);
    // The stored file is gone, its record stays.
    const [row] = await sql('select * from media_assets where id = $1', [media]);
    expect(row).toMatchObject({ status: 'deleted', original_filename: 'cut.mp4' });
    expect(row.purged_at).not.toBeNull();
    expect(objects.has(row.object_key)).toBe(false);
  });
});

describe('after approval', () => {
  it('takes a post back, and a new approval makes one new post', async () => {
    const post = await draft();
    await approve(post);
    const back = await doIt(post.id, 'take_back');
    expect(back.post).toMatchObject({ status: 'draft', version: 2, approved_at: null, targets: [] });
    expect(zernio.posts).toHaveLength(0);
    // The approval of version 1 is worth nothing now.
    expect((await approve(post)).status).toBe(409);
    expect((await approve({ id: post.id, version: 2 })).post.status).toBe('scheduled');
    expect(zernio.posts).toHaveLength(1);
  });

  it('refuses to take a post back at the last moment', async () => {
    const post = await draft({ platforms: everywhere });
    await approve(post);
    await sql(`update content_posts set scheduled_for = now() + interval '19 minutes' where id = $1`, [post.id]);
    expect((await doIt(post.id, 'take_back')).error).toMatch(/less than 20 minutes/);
    expect(zernio.posts).toHaveLength(1);
  });

  it('sends only the failed platform again', async () => {
    const post = await draft({ platforms: everywhere });
    await approve(post);
    zernio.publish(zernio.posts[0].id, ['tiktok']);
    await cronRun();
    expect(await stored(post.id)).toMatchObject({
      status: 'partial',
      last_error: 'TikTok: The platform refused the video',
    });
    expect((await doIt(post.id, 'take_back')).status).toBe(409);
    expect((await doIt(post.id, 'try_again')).post.status).toBe('publishing');
    zernio.publish(zernio.posts[0].id);
    await cronRun();
    expect(await stored(post.id)).toMatchObject({ status: 'published', last_error: null });
  });

  it('copies a post without its time or the word about its footage', async () => {
    const final = await addFile();
    const post = await draft({ media_ids: [final], no_client_footage: true });
    await approve(post);
    await call(deleteFile, { method: 'DELETE', id: final });
    const copy = await doIt(post.id, 'duplicate');
    expect(copy.post).toMatchObject({
      status: 'draft',
      caption: 'Before and after',
      media_ids: [],
      no_client_footage: false,
      scheduled_for: null,
    });
    expect(copy.post.id).not.toBe(post.id);
  });

  it('notices that a post was deleted in Zernio', async () => {
    const post = await draft();
    await approve(post);
    zernio.posts = [];
    await cronRun();
    expect(await stored(post.id)).toMatchObject({ status: 'cancelled', last_error: 'It was deleted in Zernio' });
    expect((await approve(post)).post.status).toBe('scheduled');
  });

  it('can only be deleted while it never left the app', async () => {
    const post = await draft();
    await approve(post);
    expect((await call(deletePost, { method: 'DELETE', id: post.id })).status).toBe(409);
    await doIt(post.id, 'take_back');
    expect((await call(deletePost, { method: 'DELETE', id: post.id })).status).toBe(200);
  });

  it('goes back and forth in review', async () => {
    const post = await draft();
    expect((await call(act, { id: post.id, body: { action: 'submit', version: 1 } })).post.status).toBe('in_review');
    signIn('second');
    const back = await call(act, { id: post.id, body: { action: 'request_changes', version: 1, note: 'Shorter' } });
    expect(back.post).toMatchObject({ status: 'changes_requested', review_note: 'Shorter' });
    const again = await call(savePost, { method: 'PATCH', id: post.id, body: post });
    expect(again.post).toMatchObject({ status: 'changes_requested', version: 2 });
    expect((await call(act, { id: post.id, body: { action: 'submit', version: 2 } })).post.review_note).toBeNull();
  });
});

const cronRun = () =>
  cron(new Request('http://app.test/', { headers: { authorization: 'Bearer cron-secret' } })).then((answer) => answer.json());

describe('live updates', () => {
  const deliver = (sent: { headers: Record<string, string>; body: string }, change: Record<string, string> = {}) =>
    webhook(new Request('http://app.test/', { method: 'POST', headers: { ...sent.headers, ...change }, body: sent.body }));

  beforeEach(() => connectWebhook('http://app.test/api/webhooks/zernio'));

  it('accepts only messages signed by Zernio, and only fresh ones', async () => {
    const real = zernio.webhookFor('post.published', 'x');
    expect((await deliver(real, { 'webhook-signature': 'v1,AAAA' })).status).toBe(401);
    expect((await deliver({ ...real, body: real.body.replace('published', 'failed') })).status).toBe(401);
    expect((await deliver(zernio.webhookFor('post.published', 'x', Date.now() - 400_000))).status).toBe(401);
    expect((await webhook(new Request('http://app.test/', { method: 'POST', body: '{}' }))).status).toBe(401);
    expect((await deliver(real)).status).toBe(200);
    // Zernio signs with every valid secret while one is being replaced.
    expect((await deliver(real, { 'webhook-signature': `v1,AAAA ${real.headers['webhook-signature']}` })).status).toBe(200);
  });

  it('registers once and repairs what is there', async () => {
    zernio.webhooks[0].isActive = false;
    await connectWebhook('http://app.test/api/webhooks/zernio');
    expect(zernio.webhooks).toHaveLength(1);
    expect(zernio.webhooks[0].isActive).toBe(true);
  });

  it('records what went out, with its links', async () => {
    const post = await draft();
    await approve(post);
    const { id } = zernio.publish(zernio.posts[0].id);
    await deliver(zernio.webhookFor('post.published', id));
    await deliver(zernio.webhookFor('post.scheduled', id)); // Late and out of order.
    expect((await stored(post.id)).status).toBe('published');
    const targets = await sql('select * from content_post_targets where post_id = $1', [post.id]);
    expect(targets).toMatchObject([{ status: 'published', url: `https://instagram.test/${id}` }]);
  });

  it('emails the admins once about a failure', async () => {
    const post = await draft();
    await approve(post);
    const { id } = zernio.publish(zernio.posts[0].id, ['instagram']);
    const message = zernio.webhookFor('post.failed', id);
    const { service } = await testDatabase();
    await refreshPost(service, id);
    await Promise.all([alertFailures(service), alertFailures(service), alertFailures(service)]);
    await deliver(message);
    await cronRun();
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0].to.sort()).toEqual(['boss@test.local', 'second@test.local']);

    // A second failure after another try is news again.
    await doIt(post.id, 'try_again');
    zernio.publish(id, ['instagram']);
    await deliver(message);
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('tries the email again when it could not be sent', async () => {
    await approve(await draft());
    const { id } = zernio.publish(zernio.posts[0].id, ['instagram']);
    sendEmail.mockResolvedValueOnce({ success: false });
    await deliver(zernio.webhookFor('post.failed', id));
    await cronRun();
    await cronRun();
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('asks Zernio to send the message again when something breaks', async () => {
    await approve(await draft());
    zernio.trouble('GET /posts/:id', 503, 3);
    expect((await deliver(zernio.webhookFor('post.published', zernio.posts[0].id))).status).toBe(502);
  });
});

describe('the daily catch-up', () => {
  it('needs the scheduler’s secret', async () => {
    expect((await cron(new Request('http://app.test/'))).status).toBe(401);
  });

  const remote = (id: string, change = {}) => ({
    id,
    status: 'scheduled',
    title: null,
    content: `Post ${id}`,
    externalId: null,
    scheduledFor: inHours(24),
    mediaItems: [],
    platforms: [{ platform: 'instagram', accountId: 'acc-instagram', status: 'pending', error: null }],
    ...change,
  });
  const row = (change = {}) => ({
    postId: null,
    accountId: 'acc-instagram',
    platform: 'instagram',
    platformPostId: 'ig-1',
    platformPostUrl: 'https://instagram.test/ig-1',
    publishedAt: inHours(-24),
    lastSyncedAt: inHours(-1),
    syncStatus: 'synced',
    metrics: { views: 10, likes: 1 },
    post: { content: 'From the phone', thumbnailUrl: 'https://cdn.test/1.jpg' },
    ...change,
  });

  it('shows what was scheduled in Zernio itself, and forgets what was deleted there', async () => {
    const id = 'a'.repeat(24);
    zernio.posts = [remote(id), remote('b'.repeat(24), { status: 'draft' })];
    await cronRun();
    await cronRun();
    const rows = () => sql('select origin, status, caption from content_posts');
    expect(await rows()).toEqual([{ origin: 'zernio', status: 'scheduled', caption: `Post ${id}` }]);
    zernio.posts = [];
    await cronRun();
    expect(await rows()).toEqual([]);
  });

  it('imports results once, whoever made the post', async () => {
    const post = await draft();
    await approve(post);
    const { id, platforms } = zernio.publish(zernio.posts[0].id);
    zernio.metrics = [
      row(),
      row({ postId: id, platformPostId: platforms[0].platformPostId, metrics: { views: 500, likes: 20 } }),
    ];
    await cronRun();
    zernio.metrics[0].metrics = { views: 12, likes: 1 };
    await cronRun();

    const results = await sql(
      `select p.origin, p.caption, t.metrics from content_posts p join content_post_targets t on t.post_id = p.id order by origin`
    );
    expect(results).toEqual([
      { origin: 'app', caption: 'Before and after', metrics: { views: 500, likes: 20 } },
      { origin: 'outside', caption: 'From the phone', metrics: { views: 12, likes: 1 } },
    ]);
  });

  it('keeps the last numbers when a platform has none to give', async () => {
    zernio.metrics = [row()];
    await cronRun();
    zernio.metrics = [row({ syncStatus: 'unavailable', metrics: { views: 0 } })];
    await cronRun();
    expect(await sql('select metrics from content_post_targets')).toEqual([{ metrics: { views: 10, likes: 1 } }]);
  });

  it('merges a post it first met on the platform', async () => {
    zernio.metrics = [row()];
    await cronRun();
    const late = remote('c'.repeat(24), { status: 'published', scheduledFor: inHours(-24) });
    Object.assign(late.platforms[0], { status: 'published', platformPostId: 'ig-1', publishedAt: inHours(-24) });
    zernio.posts = [late];
    zernio.metrics = [row({ postId: late.id })];
    await cronRun();
    const posts = await sql(`select origin, thumbnail_url, metrics from content_posts p
      join content_post_targets t on t.post_id = p.id`);
    expect(posts).toEqual([
      { origin: 'zernio', thumbnail_url: 'https://cdn.test/1.jpg', metrics: { views: 10, likes: 1 } },
    ]);
  });

  it('still alerts and cleans up when Zernio is down, and says so', async () => {
    await approve(await draft());
    zernio.publish(zernio.posts[0].id, ['instagram']);
    await cronRun();
    sendEmail.mockClear();
    await sql('update content_posts set failure_alerted_at = null');
    zernio.trouble('GET /posts', 503, 3);
    zernio.trouble('GET /accounts', 503, 3);
    await cronRun();
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect((await sql('select error from content_sync'))[0].error).toBe('Something went wrong');
  });
});
