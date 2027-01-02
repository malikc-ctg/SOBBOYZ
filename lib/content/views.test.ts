import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => import('./testing/server'));
vi.mock('@/lib/content/r2', () => import('./testing/storage'));
vi.mock('@/lib/resend', () => ({ sendEmail: vi.fn(async () => ({ success: true })) }));

import { GET as readHome } from '@/app/api/content/home/route';
import { GET as readResults } from '@/app/api/content/performance/route';
import { GET as readPosts, POST as createPost } from '@/app/api/content/posts/route';
import { runSync } from './sync';
import { addDays, fromToronto, torontoDay } from './time';
import { FakeZernio } from './testing/fake-zernio';
import { JOBS, call, createServiceClient, resetScene, signIn, testDatabase } from './testing/server';
import { resetStorage } from './testing/storage';

const zernio = new FakeZernio();
const sql: Awaited<ReturnType<typeof testDatabase>>['sql'] = async (...args) => (await testDatabase()).sql(...args);
const today = torontoDay(new Date());

beforeAll(async () => {
  process.env.ZERNIO_API_URL = await zernio.start();
  process.env.ZERNIO_API_KEY = 'test-key';
});
afterAll(() => zernio.stop());
beforeEach(async () => {
  await resetScene();
  resetStorage();
  zernio.reset();
});

async function addFile(name: string, { stage = 'final', job = null as string | null, status = 'ready' } = {}) {
  const [row] = await sql(
    `insert into media_assets (object_key, original_filename, content_type, kind, size_bytes, fingerprint, status, upload_id,
       part_size, stage, job_id)
     values ($1, $1, 'video/mp4', 'video', 1, $2, $3, 'u', 5242880, $4, $5) returning id`,
    [name, 'a'.repeat(64), status, stage, job]
  );
  return row.id as string;
}

interface Numbers {
  views?: number;
  reach?: number;
  likes?: number;
}

/** A post that came from Zernio, where no approval of ours is needed. */
async function addPost(caption: string, when: Date, numbers?: Numbers, platform = 'instagram') {
  const [{ id }] = await sql(
    `insert into content_posts (origin, status, caption, zernio_post_id, scheduled_for, published_at)
     values ('zernio', $1, $2, $3, $4, $5) returning id`,
    [numbers ? 'published' : 'scheduled', caption, `z-${caption}`, when, numbers ? when : null]
  );
  await sql(`insert into content_post_targets (post_id, platform, account_id, status, metrics) values ($1, $2, $3, $4, $5)`, [
    id,
    platform,
    `acc-${platform}`,
    numbers ? 'published' : 'pending',
    numbers ?? null,
  ]);
  return id as string;
}

const daysAgo = (count: number) => new Date(Date.now() - count * 24 * 3_600_000);
const blank = {
  title: '',
  caption: '',
  platforms: [],
  media_ids: [] as string[],
  source_ids: [] as string[],
  cover_asset_id: null,
  cover_ms: null,
  no_client_footage: false,
  scheduled_for: null as string | null,
};
const write = async (change = {}) => (await call(createPost, { body: { ...blank, ...change } })).post.id as string;
const captions = (posts: { caption: string }[]) => posts.map((post) => post.caption).sort();

describe('the calendar', () => {
  it('sorts posts into Toronto days, whatever the hour', async () => {
    await addPost('last minute of the day', fromToronto('2027-03-10', '23:59'));
    await addPost('first minute of the next', fromToronto('2027-03-11', '00:00'));
    const on = async (from: string, to: string) => captions((await call(readPosts, { query: `?from=${from}&to=${to}` })).posts);
    expect(await on('2027-03-10', '2027-03-11')).toEqual(['last minute of the day']);
    expect(await on('2027-03-11', '2027-03-12')).toEqual(['first minute of the next']);
    expect((await call(readPosts, { query: '?from=2027-03-10&to=soon' })).status).toBe(400);
  });
});

describe('a draft nobody wrote in', () => {
  it('stays out of sight and is gone after a day, unlike one with a word or a file in it', async () => {
    const empty = await write({ scheduled_for: fromToronto(addDays(today, 1), '18:00').toISOString() });
    const words = await write({ caption: 'Started' });
    const file = await write({ media_ids: [await addFile('cut.mp4')] });
    const clips = await write({ source_ids: [await addFile('raw.mp4', { stage: 'before' })] });

    const { waiting, upcoming } = await call(readHome);
    expect(waiting.map((post: any) => post.id).sort()).toEqual([words, file, clips].sort());
    expect(upcoming).toEqual([]);

    const service = await createServiceClient();
    const left = async () => (await sql('select id from content_posts')).map((post) => post.id).sort();
    await runSync(service, 0);
    expect(await left()).toEqual([empty, words, file, clips].sort());
    await sql(`update content_posts set created_at = now() - interval '25 hours'`);
    await sql(`update content_sync set started_at = null`);
    await runSync(service, 0);
    expect(await left()).toEqual([words, file, clips].sort());
  });
});

describe('the home page', () => {
  it('shows the next two weeks, the unused cuts and the raw footage', async () => {
    await addPost('this morning', fromToronto(today, '00:00'));
    await addPost('in 13 days', fromToronto(addDays(today, 13), '23:00'));
    await addPost('in 14 days', fromToronto(addDays(today, 14), '00:00'));
    await addPost('yesterday', fromToronto(addDays(today, -1), '23:59'), { views: 1 });
    const used = await addFile('used.mp4');
    await addFile('waiting.mp4');
    await addFile('raw.mov', { stage: 'before' });
    await write({ media_ids: [used] });

    const home = await call(readHome);
    expect(home.today).toBe(today);
    expect(captions(home.upcoming)).toEqual(['in 13 days', 'this morning']);
    expect(home.ready.map((file: any) => file.original_filename)).toEqual(['waiting.mp4']);
    expect(home.fresh.map((file: any) => file.original_filename)).toEqual(['raw.mov']);
  });

  it('puts the posts that beat their platform’s average first', async () => {
    for (let i = 0; i < 6; i++) await addPost(`usual ${i}`, daysAgo(40 + i), { views: 100 });
    await addPost('hit', daysAgo(3), { views: 900 });
    const { best } = await call(readHome);
    expect(best).toHaveLength(1);
    expect(best[0]).toMatchObject({ platform: 'instagram', views: 900, post: { caption: 'hit' } });
    expect(best[0].times).toBeCloseTo(900 / (1500 / 7));
  });

  it('is for staff only', async () => {
    signIn('rep');
    expect((await call(readHome)).status).toBe(200);
    for (const person of ['cleaner', 'shopper', null] as const) {
      signIn(person);
      const { status, ...rest } = await call(readHome);
      expect([401, 403]).toContain(status);
      expect(Object.keys(rest)).toEqual(['error']);
    }
  });
});

describe('the results', () => {
  it('lists the posts of the period with their numbers', async () => {
    await addPost('recent', daysAgo(10), { views: 120, reach: 90, likes: 4 });
    await addPost('older', daysAgo(60), { views: 50 }, 'tiktok');
    await addPost('planned', daysAgo(-2));
    const names = async (days: number) =>
      (await call(readResults, { query: `?days=${days}` })).posts.map((post: any) => post.name);
    expect(await names(30)).toEqual(['recent']);
    expect(await names(90)).toEqual(['recent', 'older']);
    expect((await call(readResults, { query: '?days=31' })).status).toBe(400);
    const { posts } = await call(readResults, { query: '?days=30' });
    expect(posts[0].targets).toEqual([{ platform: 'instagram', url: null, metrics: { views: 120, reach: 90, likes: 4 } }]);
  });

  it('goes back to the clips a post was cut from, even deleted ones, else to the posted file', async () => {
    const cut = await addFile('cut.mp4');
    const before = await addFile('before.mov', { stage: 'before', job: JOBS.allowed });
    const gone = await addFile('gone.mov', { stage: 'after', status: 'deleted' });
    const first = await addPost('from clips', daysAgo(2), { views: 10 });
    const second = await addPost('from the cut', daysAgo(1), { views: 20 });
    await sql('update content_posts set media_ids = $2, source_ids = $3 where id = $1', [first, [cut], [before, gone]]);
    await sql('update content_posts set media_ids = $2, source_ids = $3 where id = $1', [second, [cut], [before]]);
    const third = await addPost('no clips', daysAgo(1), { views: 30 });
    await sql('update content_posts set media_ids = $2 where id = $1', [third, [cut]]);

    const { clips } = await call(readResults, { query: '?days=30' });
    const byName = Object.fromEntries(clips.map((clip: any) => [clip.name, clip]));
    expect(Object.keys(byName).sort()).toEqual(['before.mov', 'cut.mp4', 'gone.mov']);
    expect(byName['before.mov']).toMatchObject({ stage: 'before', job_number: 'SOB-1', deleted: false });
    expect(byName['before.mov'].post_ids.sort()).toEqual([first, second].sort());
    expect(byName['cut.mp4'].post_ids).toEqual([third]);
    expect(byName['gone.mov']).toMatchObject({ stage: 'after', deleted: true, preview_url: null, post_ids: [first] });
  });
});
