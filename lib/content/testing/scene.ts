/**
 * For tests about posts: files, drafts and the steps people take with them, through
 * the real routes and against the stand-in for Zernio. The test file itself has to
 * replace @/lib/supabase/server and @/lib/content/r2 with the ones in this folder.
 */
import { POST as createPost } from '@/app/api/content/posts/route';
import { POST as act } from '@/app/api/content/posts/[id]/actions/route';
import { PUT as putConsent } from '@/app/api/content/jobs/[id]/consent/route';
import { POST as webhook } from '@/app/api/webhooks/zernio/route';
import { GET as cron } from '@/app/api/cron/content-sync/route';
import type { PostContent } from '../post-rules';
import { FakeZernio } from './fake-zernio';
import { JOBS, call, resetScene, testDatabase } from './server';
import { objects, resetStorage } from './storage';

export const zernio = new FakeZernio();
export const sql: Awaited<ReturnType<typeof testDatabase>>['sql'] = async (...args) => (await testDatabase()).sql(...args);

export async function startZernio() {
  process.env.ZERNIO_API_URL = await zernio.start();
  process.env.ZERNIO_API_KEY = 'test-key';
  process.env.CRON_SECRET = 'cron-secret';
}

export async function resetAll() {
  await resetScene();
  resetStorage();
  zernio.reset();
}

export const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

interface FileOptions {
  job?: string | null;
  kind?: 'video' | 'image';
  type?: string;
  seconds?: number | null;
}

/** A finished upload. Returns its id. */
export async function addFile({ job = null, kind = 'video', type, seconds = 20 }: FileOptions = {}): Promise<string> {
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

export const instagram = { platform: 'instagram' as const, accountId: 'acc-instagram', caption: null };
export const everywhere: PostContent['platforms'] = [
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

export interface Draft {
  id: string;
  version: number;
  content: PostContent;
}

export async function draft(change: Partial<PostContent> = {}): Promise<Draft> {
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

export const approve = (post: { id: string; version: number }, extra = {}) =>
  call(act, { id: post.id, body: { action: 'approve', version: post.version, confirmedTikTok: true, ...extra } });
export const doIt = (id: string, action: string) => call(act, { id, body: { action } });
export const allow = (job: string, allowed: boolean, note?: string) =>
  call(putConsent, { method: 'PUT', id: job, body: { allowed, note } });
export const stored = async (id: string) => (await sql('select * from content_posts where id = $1', [id]))[0];

/** The posting time comes, long after the approval. Returns what Zernio has then. */
export async function goOut(failing: string[] = []) {
  await sql(`update content_posts set sending_started_at = sending_started_at - interval '1 hour'`);
  return zernio.publish(zernio.posts[0].id, failing);
}

/** A post somebody made in Zernio itself. */
export const remotePost = (id: string, change: Record<string, unknown> = {}) => ({
  id,
  status: 'scheduled',
  title: null,
  content: `Post ${id}`,
  externalId: null,
  scheduledFor: inHours(24),
  mediaItems: [],
  platforms: [{ platform: 'instagram', accountId: 'acc-instagram', status: 'pending', error: null }] as Record<string, unknown>[],
  ...change,
});

/** What the scheduler does every morning. */
export const cronRun = () =>
  cron(new Request('http://app.test/', { headers: { authorization: 'Bearer cron-secret' } })).then((answer) => answer.json());

/** Hands a message of Zernio to our webhook, if need be with other headers. */
export const receive = (sent: { headers: Record<string, string>; body: string }, change: Record<string, string> = {}) =>
  webhook(new Request('http://app.test/', { method: 'POST', headers: { ...sent.headers, ...change }, body: sent.body }));
