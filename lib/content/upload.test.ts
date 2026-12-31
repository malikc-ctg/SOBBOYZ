import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, any>;
const db: { user: Row | null; tables: Record<string, Row[]> } = { user: null, tables: {} };
const store: {
  uploads: Map<string, { key: string; parts: Map<number, Uint8Array> }>;
  objects: Map<string, Uint8Array>;
} = { uploads: new Map(), objects: new Map() };

/** Stand-in for the parts of the Supabase query builder these routes use. */
function query(table: string) {
  const filters: ((r: Row) => boolean)[] = [];
  let change: Row | null = null;
  let added: Row | null = null;
  const run = () => {
    const rows = (db.tables[table] ??= []);
    if (added) return [added];
    const found = rows.filter((r) => filters.every((f) => f(r)));
    if (change) found.forEach((r) => Object.assign(r, change));
    return found;
  };
  const q: any = {
    select: () => q,
    order: () => q,
    limit: () => q,
    eq: (k: string, v: any) => (filters.push((r) => r[k] === v), q),
    is: (k: string, v: any) => (filters.push((r) => (r[k] ?? null) === v), q),
    in: (k: string, v: any[]) => (filters.push((r) => v.includes(r[k])), q),
    ilike: (k: string, v: string) => (filters.push((r) => r[k] === v), q),
    insert: (row: Row) => ((added = { created_at: new Date().toISOString(), ...row }), (db.tables[table] ??= []).push(added), q),
    update: (values: Row) => ((change = values), q),
    maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
    single: async () => ({ data: run()[0] ?? null, error: null }),
    then: (resolve: any) => resolve({ data: run(), error: null }),
  };
  return q;
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: db.user }, error: null }) } }),
  createServiceClient: async () => ({ from: query }),
}));

const gone = () => Object.assign(new Error('gone'), { name: 'NoSuchUpload' });
const need = (id: string) => {
  const upload = store.uploads.get(id);
  if (!upload) throw gone();
  return upload;
};

vi.mock('@/lib/content/r2', () => ({
  isStorageConfigured: () => true,
  isUploadGone: (e: any) => e?.name === 'NoSuchUpload',
  createUpload: async (key: string) => {
    const id = `up${store.uploads.size + 1}-${Math.random()}`;
    store.uploads.set(id, { key, parts: new Map() });
    return id;
  },
  signPart: async (_key: string, uploadId: string, n: number) => `mem://${uploadId}/${n}/${Math.random()}`,
  listParts: async (_key: string, uploadId: string) =>
    Array.from(need(uploadId).parts, ([partNumber, bytes]) => ({ partNumber, size: bytes.length, etag: `e${partNumber}` })),
  completeUpload: async (key: string, uploadId: string, parts: { partNumber: number }[]) => {
    const upload = need(uploadId);
    const bytes = await new Blob(
      [...parts].sort((a, b) => a.partNumber - b.partNumber).map((p) => upload.parts.get(p.partNumber) as BlobPart)
    ).arrayBuffer();
    store.objects.set(key, new Uint8Array(bytes));
    store.uploads.delete(uploadId);
  },
  abortUpload: async (_key: string, uploadId: string) => void store.uploads.delete(uploadId),
  objectSize: async (key: string) => store.objects.get(key)?.length ?? null,
  signDownload: async (key: string) => `https://storage.test/${key}`,
}));

import { POST as start } from '@/app/api/content/uploads/route';
import { DELETE as cancel } from '@/app/api/content/uploads/[id]/route';
import { POST as sign } from '@/app/api/content/uploads/[id]/parts/route';
import { POST as complete } from '@/app/api/content/uploads/[id]/complete/route';
import { GET as list } from '@/app/api/content/assets/route';
import { GET as open } from '@/app/api/content/assets/[id]/url/route';
import { PART_BYTES, fileType } from './files';
import { UploadError, fingerprintFile, uploadFile, type PutPart } from './upload-client';

const JOB = '11111111-1111-4111-8111-111111111111';
const OTHER_JOB = '22222222-2222-4222-8222-222222222222';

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
  const upload = store.uploads.get(uploadId);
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

const signIn = (id: string, role: string) => {
  db.user = { id, email: `${id}@test.ca` };
  db.tables.profiles = [{ id, role }];
};
const assets = () => db.tables.media_assets ?? [];
const storedBytes = (assetId: string) => store.objects.get(assets().find((a) => a.id === assetId)!.object_key)!;
const sameBytes = async (assetId: string, file: File) =>
  Buffer.from(storedBytes(assetId)).equals(Buffer.from(await file.arrayBuffer()));

beforeEach(() => {
  sent.length = 0;
  store.uploads.clear();
  store.objects.clear();
  db.tables = {
    media_assets: [],
    employees: [{ id: 'emp1', profile_id: 'cleaner', email: 'cleaner@test.ca' }],
    jobs: [
      { id: JOB, assigned_employee_id: 'emp1' },
      { id: OTHER_JOB, assigned_employee_id: 'emp9' },
    ],
    job_cleaners: [],
    job_offers: [{ id: 'o1', job_id: OTHER_JOB, employee_id: 'emp1', status: 'pending' }],
  };
  signIn('boss', 'admin');
});

describe('resumable upload', () => {
  it('stores the file unchanged', async () => {
    const file = video();
    const { assetId } = await upload(file);
    expect(assets()[0]).toMatchObject({ status: 'ready', content_type: 'video/quicktime', size_bytes: file.size });
    expect(await sameBytes(assetId, file)).toBe(true);
  });

  it('after an interruption, sends only what storage does not have', async () => {
    const file = video();
    const stopAfterTwo: PutPart = async (url, body, options) => {
      if (sent.length >= 2) throw new UploadError('offline');
      await putPart(url, body, options);
    };
    await expect(upload(file, { putPart: stopAfterTwo, concurrency: 1, maxAttempts: 2 })).rejects.toThrow('offline');
    expect(assets()[0].status).toBe('uploading');

    // Phones rename a file and change its date when it is picked again.
    const again = new File([file], 'IMG_0002.mov', { lastModified: Date.now() + 5000 });
    let resumed = false;
    sent.length = 0;
    const { assetId } = await upload(again, { onStart: (_id, was) => (resumed = was) });

    expect(resumed).toBe(true);
    expect([...sent].sort()).toEqual([3, 4]);
    expect(assets()).toHaveLength(1);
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
    store.uploads.clear();
    const { assetId } = await upload(file);
    expect(assets().map((a) => a.status)).toEqual(['aborted', 'ready']);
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
    expect(new Set(assets().map((a) => a.object_key)).size).toBe(2);
  });

  it('gives no more part links and cannot be cancelled', async () => {
    const { assetId } = await upload(video());
    const links = await sign(request('/x', { partNumbers: [1] }), { params: { id: assetId } });
    expect(links.status).toBe(409);
    const removed = await cancel(request('/x', undefined, 'DELETE'), { params: { id: assetId } });
    expect(removed.status).toBe(409);
    expect(store.objects.size).toBe(1);
  });

  it('answers a repeated finish request without rewriting', async () => {
    const { assetId } = await upload(video());
    const again = await complete(request('/x'), { params: { id: assetId } });
    expect(await again.json()).toEqual({ status: 'ready' });
  });
});

describe('who can use the library', () => {
  const body = (extra: Row = {}) => ({ filename: 'a.mov', size: 10, fingerprint: 'a'.repeat(64), ...extra });

  it('refuses visitors and customers', async () => {
    db.user = null;
    expect((await start(request('/x', body()))).status).toBe(401);
    signIn('shopper', 'customer');
    expect((await start(request('/x', body()))).status).toBe(403);
    expect((await list(request('/api/content/assets', undefined, 'GET'))).status).toBe(403);
  });

  it('lets a cleaner upload only to a job they are working', async () => {
    signIn('cleaner', 'employee');
    expect((await start(request('/x', body()))).status).toBe(403);
    // An offer that has not been accepted is not an assignment.
    expect((await start(request('/x', body({ jobId: OTHER_JOB })))).status).toBe(403);
    expect((await start(request('/x', body({ jobId: JOB })))).status).toBe(200);
  });

  it('keeps other people’s files away from a cleaner', async () => {
    const { assetId } = await upload(video());
    signIn('cleaner', 'employee');
    const listed = await (await list(request('/api/content/assets', undefined, 'GET'))).json();
    expect(listed.assets).toEqual([]);
    expect((await open(request('/x', undefined, 'GET'), { params: { id: assetId } })).status).toBe(404);
  });

  it('keeps one person out of another’s unfinished upload', async () => {
    const { assetId } = await (await start(request('/x', body()))).json();
    signIn('rep', 'sales');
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
