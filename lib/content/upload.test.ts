import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => import('./testing/server'));
vi.mock('@/lib/content/r2', () => import('./testing/storage'));

import { POST as start } from '@/app/api/content/uploads/route';
import { DELETE as cancel } from '@/app/api/content/uploads/[id]/route';
import { POST as sign } from '@/app/api/content/uploads/[id]/parts/route';
import { POST as complete } from '@/app/api/content/uploads/[id]/complete/route';
import { GET as list } from '@/app/api/content/assets/route';
import { GET as open } from '@/app/api/content/assets/[id]/url/route';
import { PART_BYTES, fileType } from './files';
import { UploadError, fingerprintFile, uploadFile, type PutPart } from './upload-client';
import { JOBS, PEOPLE, resetScene, signIn, testDatabase } from './testing/server';
import { objects, resetStorage, uploads } from './testing/storage';

const request = (url: string, body?: unknown, method = 'POST') =>
  new Request(`http://app.test${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** Sends the browser code's requests to the real route handlers. */
const fetcher = (async (url: string, init: RequestInit) => {
  const req = new Request(`http://app.test${url}`, { method: init.method, body: init.body });
  const [, id, action] = url.match(/uploads(?:\/([^/]+)\/(\w+))?$/)!;
  if (!id) return start(req);
  return (action === 'parts' ? sign : complete)(req, { params: { id } });
}) as unknown as typeof fetch;

const sent: number[] = [];
const putPart: PutPart = async (url, body) => {
  const [, uploadId, n] = url.match(/^mem:\/\/([^/]+)\/(\d+)\//)!;
  const upload = uploads.get(uploadId);
  if (!upload) throw new UploadError('Storage refused a part', 404);
  upload.parts.set(Number(n), new Uint8Array(await body.arrayBuffer()));
  sent.push(Number(n));
};

function video(name = 'clip.mov', seed = 1, size = PART_BYTES * 3 + 1234) {
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i += 4096) bytes[i] = (i / 4096 + seed) % 251;
  return new File([bytes], name);
}

const upload = (file: File, extra: Partial<Parameters<typeof uploadFile>[0]> = {}) =>
  uploadFile({ file, fetcher, putPart, sleep: async () => {}, ...extra });

const assets = async () => (await testDatabase()).sql('select * from media_assets order by created_at');
const sameBytes = async (assetId: string, file: File) => {
  const asset = (await assets()).find((one) => one.id === assetId)!;
  return Buffer.from(objects.get(asset.object_key)!).equals(Buffer.from(await file.arrayBuffer()));
};

beforeEach(async () => {
  sent.length = 0;
  resetStorage();
  await resetScene();
});

describe('resumable upload', () => {
  it('stores the file unchanged', async () => {
    const file = video();
    const { assetId } = await upload(file);
    expect((await assets())[0]).toMatchObject({ status: 'ready', content_type: 'video/quicktime', size_bytes: file.size });
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('after an interruption, sends only what storage does not have', async () => {
    const file = video();
    const stopAfterTwo: PutPart = async (url, body, options) => {
      if (sent.length >= 2) throw new UploadError('offline');
      await putPart(url, body, options);
    };
    await expect(upload(file, { putPart: stopAfterTwo, concurrency: 1, maxAttempts: 2 })).rejects.toThrow('offline');
    expect((await assets())[0].status).toBe('uploading');

    // Phones rename a file and change its date when it is picked again.
    const again = new File([file], 'IMG_0002.mov', { lastModified: Date.now() + 5000 });
    let resumed = false;
    sent.length = 0;
    const { assetId } = await upload(again, { onStart: (_id, was) => (resumed = was) });

    expect(resumed).toBe(true);
    expect([...sent].sort()).toEqual([3, 4]);
    expect(await assets()).toHaveLength(1);
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('retries dropped connections and replaces expired links', async () => {
    const failed = new Set<string>();
    const flaky: PutPart = async (url, body, options) => {
      const part = url.split('/')[3];
      if (!failed.has(part)) {
        failed.add(part);
        throw new UploadError('nope', part === '1' ? 403 : 0);
      }
      await putPart(url, body, options);
    };
    const file = video();
    const { assetId } = await upload(file, { putPart: flaky });
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('re-sends a part that storage holds incompletely', async () => {
    let cut = true;
    const truncating: PutPart = async (url, body, options) => {
      const short = cut && url.split('/')[3] === '2';
      if (short) cut = false;
      await putPart(url, short ? body.slice(0, 100) : body, options);
    };
    const file = video();
    const { assetId } = await upload(file, { putPart: truncating });
    expect(sent.filter((n) => n === 2)).toHaveLength(2);
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('starts again when storage has dropped the unfinished upload', async () => {
    const file = video();
    const failing: PutPart = async () => {
      throw new UploadError('offline');
    };
    await expect(upload(file, { putPart: failing, maxAttempts: 1 })).rejects.toThrow();
    uploads.clear();
    const { assetId } = await upload(file);
    expect((await assets()).map((a) => a.status)).toEqual(['aborted', 'ready']);
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('gives a different file its own upload, even with the same name and size', async () => {
    expect(await fingerprintFile(video('a.mov', 1))).not.toBe(await fingerprintFile(video('a.mov', 2)));
  });
});

describe('a finished original cannot be overwritten', () => {
  it('uploading the same file again makes a second object', async () => {
    const file = video();
    const first = await upload(file);
    const second = await upload(file);
    expect(second.assetId).not.toBe(first.assetId);
    expect(new Set((await assets()).map((a) => a.object_key)).size).toBe(2);
  });

  it('gives no more part links and cannot be cancelled', async () => {
    const { assetId } = await upload(video());
    const links = await sign(request('/x', { partNumbers: [1] }), { params: { id: assetId } });
    expect(links.status).toBe(409);
    const removed = await cancel(request('/x', undefined, 'DELETE'), { params: { id: assetId } });
    expect(removed.status).toBe(409);
    expect(objects.size).toBe(1);
  });

  it('answers a repeated finish request without rewriting', async () => {
    const { assetId } = await upload(video());
    const again = await complete(request('/x'), { params: { id: assetId } });
    expect(await again.json()).toEqual({ status: 'ready' });
  });
});

describe('what is known about a file', () => {
  it('keeps the stage and tags chosen with the upload, and the later choice when it resumes', async () => {
    const file = video();
    const failing: PutPart = async () => {
      throw new UploadError('offline');
    };
    await expect(upload(file, { stage: 'before', putPart: failing, maxAttempts: 1 })).rejects.toThrow();
    await upload(file, { stage: 'after', tags: ['Oven ', 'oven', 'Move  out'] });
    expect(await assets()).toMatchObject([{ stage: 'after', tags: ['oven', 'move out'], status: 'ready' }]);
  });
});

describe('who can use the library', () => {
  const body = (extra: Record<string, unknown> = {}) => ({ filename: 'a.mov', size: 10, fingerprint: 'a'.repeat(64), ...extra });

  it('refuses visitors and customers', async () => {
    signIn(null);
    expect((await start(request('/x', body()))).status).toBe(401);
    signIn('shopper');
    expect((await start(request('/x', body()))).status).toBe(403);
    expect((await list(request('/api/content/assets', undefined, 'GET'))).status).toBe(403);
  });

  it('lets a cleaner upload only to a job they are working', async () => {
    signIn('cleaner');
    expect((await start(request('/x', body()))).status).toBe(403);
    // An offer that has not been accepted is not an assignment.
    expect((await start(request('/x', body({ jobId: JOBS.offered })))).status).toBe(403);
    expect((await start(request('/x', body({ jobId: JOBS.allowed })))).status).toBe(200);
    // Nor does an old one count, once the job went to somebody else.
    const { sql } = await testDatabase();
    await sql(`update job_offers set status = 'accepted' where job_id = $1`, [JOBS.offered]);
    expect((await start(request('/x', body({ jobId: JOBS.offered })))).status).toBe(403);
  });

  it('keeps other people’s files away from a cleaner', async () => {
    const { assetId } = await upload(video());
    signIn('cleaner');
    const listed = await (await list(request('/api/content/assets', undefined, 'GET'))).json();
    expect(listed).toEqual({ files: [], total: 0 });
    expect((await open(request('/x', undefined, 'GET'), { params: { id: assetId } })).status).toBe(404);
  });

  it('keeps one person out of another’s unfinished upload', async () => {
    const { assetId } = await (await start(request('/x', body()))).json();
    signIn('rep');
    expect((await sign(request('/x', { partNumbers: [1] }), { params: { id: assetId } })).status).toBe(404);
    expect((await complete(request('/x'), { params: { id: assetId } })).status).toBe(404);
    expect((await cancel(request('/x', undefined, 'DELETE'), { params: { id: assetId } })).status).toBe(404);
  });

  it('refuses files a browser could run', async () => {
    for (const filename of ['x.html', 'x.svg', 'x.js', 'mov', '__proto__']) {
      expect(fileType(filename)).toBeNull();
      expect((await start(request('/x', body({ filename })))).status).toBe(415);
    }
  });
});
