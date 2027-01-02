import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => import('./testing/server'));
vi.mock('@/lib/content/r2', () => import('./testing/storage'));

import { GET as search } from '@/app/api/content/assets/route';
import { DELETE as remove, GET as read, PATCH as change } from '@/app/api/content/assets/[id]/route';
import { POST as savePreview } from '@/app/api/content/assets/[id]/preview/route';
import { GET as openFile } from '@/app/api/content/assets/[id]/url/route';
import { GET as findJobs } from '@/app/api/content/jobs/route';
import { JOBS, PEOPLE, call, resetScene, signIn, testDatabase, type Person } from './testing/server';
import { objects, resetStorage } from './testing/storage';

const sql: Awaited<ReturnType<typeof testDatabase>>['sql'] = async (...args) => (await testDatabase()).sql(...args);

interface Added {
  job?: string | null;
  stage?: string;
  tags?: string[];
  by?: Person;
  kind?: string;
  status?: string;
}

async function add(
  name: string,
  { job = null, stage = 'other', tags = [], by = 'boss', kind = 'video', status = 'ready' }: Added = {}
) {
  const key = `originals/${name}-${Math.random()}`;
  objects.set(key, new Uint8Array([1]));
  const [row] = await sql(
    `insert into media_assets (object_key, original_filename, content_type, kind, size_bytes, fingerprint, status, upload_id,
       part_size, job_id, stage, tags, uploaded_by)
     values ($1, $2, 'video/mp4', $3, 1, $4, $5, 'u', 5242880, $6, $7, $8, $9) returning id`,
    [key, name, kind, 'a'.repeat(64), status, job, stage, tags, PEOPLE[by].id]
  );
  return row.id as string;
}

const find = async (query: string) => {
  const { files } = await call(search, { query: `?${query}` });
  return files.map((file: any) => file.original_filename).sort();
};

beforeEach(async () => {
  resetStorage();
  await resetScene();
});

describe('searching', () => {
  beforeEach(async () => {
    await add('IMG_1.mov', { job: JOBS.allowed, stage: 'before', tags: ['oven'] });
    await add('IMG_2.mov', { job: JOBS.allowed, stage: 'after', tags: ['oven'] });
    await add('IMG_3.mov', { job: JOBS.silent, stage: 'before', by: 'cleaner' });
    await add('logo.png', { kind: 'image' });
    await add('IMG_9.mov', { job: JOBS.allowed, stage: 'before', status: 'uploading' });
  });

  it('finds every "before" clip of one job', async () => {
    expect(await find(`jobId=${JOBS.allowed}&stage=before`)).toEqual(['IMG_1.mov']);
    expect(await find('q=before+SOB-1')).toEqual(['IMG_1.mov']);
  });

  it('looks at names, tags, clients, addresses, services and uploaders, all words at once', async () => {
    expect(await find('q=OVEN')).toEqual(['IMG_1.mov', 'IMG_2.mov']);
    expect(await find('q=ava')).toEqual(['IMG_1.mov', 'IMG_2.mov']);
    expect(await find('q=example+offices')).toEqual(['IMG_3.mov']);
    expect(await find('q=king+deep+after')).toEqual(['IMG_2.mov']);
    expect(await find('q=cleo')).toEqual(['IMG_3.mov']);
    expect(await find('q=oven+cleo')).toEqual([]);
    expect(await find('kind=image')).toEqual(['logo.png']);
  });

  it('treats % and _ as ordinary characters', async () => {
    expect(await find('q=%25')).toEqual([]);
    expect(await find('q=img_1')).toEqual(['IMG_1.mov']);
    expect(await find('q=img_')).toEqual(['IMG_1.mov', 'IMG_2.mov', 'IMG_3.mov']);
    expect(await find(`q=${encodeURIComponent("'; drop table media_assets; --")}`)).toEqual([]);
  });

  it('says whose footage may be used', async () => {
    const { files, total } = await call(search, { query: '?q=mov' });
    expect(total).toBe(3);
    expect(Object.fromEntries(files.map((file: any) => [file.original_filename, file.consent]))).toEqual({
      'IMG_1.mov': true,
      'IMG_2.mov': true,
      'IMG_3.mov': false,
    });
  });

  it('shows a cleaner their own files, without the client', async () => {
    signIn('cleaner');
    const { files } = await call(search);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({ original_filename: 'IMG_3.mov', customer_name: null, uploader_name: null });
    // The full record, with the posts that use it, is for staff.
    expect((await call(read, { id: files[0].id })).status).toBe(403);
    expect((await call(findJobs)).status).toBe(403);
  });

  it('refuses a search it does not understand', async () => {
    for (const query of ['?jobId=1', '?stage=nope', '?kind=audio', '?ids=1,2']) {
      expect((await call(search, { query })).status).toBe(400);
    }
  });

  it('finds jobs by number or client', async () => {
    const numbers = async (query: string) =>
      (await call(findJobs, { query })).jobs.map((job: any) => `${job.job_number} ${job.customer_name} ${job.consent}`);
    expect(await numbers('?q=sob-1')).toEqual(['SOB-1 Ava Sample true']);
    expect(await numbers('?q=offices')).toEqual(['SOB-3 Example Offices false', 'SOB-2 Example Offices false']);
    expect(await numbers('')).toHaveLength(3);
  });
});

describe('changing a file', () => {
  it('saves its stage, tags and job, and records a changed job', async () => {
    const id = await add('a.mov', { job: JOBS.silent });
    const answer = await call(change, {
      method: 'PATCH',
      id,
      body: { stage: 'after', tags: ['Oven', ' oven'], jobId: JOBS.allowed },
    });
    expect(answer.file).toMatchObject({ stage: 'after', tags: ['oven'], job_number: 'SOB-1', consent: true });
    expect(await sql('select action, old_values, new_values from audit_logs')).toEqual([
      { action: 'content.file_job_changed', old_values: { job_id: JOBS.silent }, new_values: { job_id: JOBS.allowed } },
    ]);
  });

  it('lets sales staff change only what they uploaded', async () => {
    const theirs = await add('a.mov', { by: 'rep' });
    const other = await add('b.mov');
    signIn('rep');
    const tag = (id: string) => call(change, { method: 'PATCH', id, body: { tags: ['x'] } });
    expect((await tag(theirs)).status).toBe(200);
    expect((await tag(other)).status).toBe(403);
    signIn('cleaner');
    expect((await tag(theirs)).status).toBe(403);
  });

  it('is deleted by admins only, for good', async () => {
    const id = await add('a.mov', { by: 'rep' });
    signIn('rep');
    expect((await call(remove, { method: 'DELETE', id })).status).toBe(403);
    expect(objects.size).toBe(1);
    signIn('boss');
    expect((await call(remove, { method: 'DELETE', id })).status).toBe(200);
    expect(objects.size).toBe(0);
    expect(await find('')).toEqual([]);
    expect((await call(read, { id })).status).toBe(404);
    expect((await call(openFile, { id })).status).toBe(404);
    // Deleting is final: the record cannot be turned back into a file that is gone.
    await expect(sql(`update media_assets set status = 'ready' where id = $1`, [id])).rejects.toThrow('cannot be changed');
  });
});

describe('previews', () => {
  const jpeg = (size = 1000) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(size)]);
  const send = (id: string, body: Buffer, query = '?width=1080&height=1920&durationMs=12500') =>
    savePreview(new Request(`http://app.test/${query}`, { method: 'POST', body: new Uint8Array(body) }), { params: { id } });

  it('keeps the first picture and the measures of the file', async () => {
    const id = await add('a.mov');
    expect((await send(id, jpeg())).status).toBe(200);
    expect(await (await send(id, jpeg(5))).json()).toEqual({ status: 'kept' });
    const { file } = await call(read, { id });
    expect(file).toMatchObject({ width: 1080, height: 1920, duration_ms: 12500 });
    expect(file.preview_url).toBe(`https://storage.test/thumbs/${id}.jpg`);
    expect(objects.get(`thumbs/${id}.jpg`)).toHaveLength(1003);
  });

  it('takes only small JPEG pictures, and only from the uploader or an admin', async () => {
    const id = await add('a.mov');
    expect((await send(id, Buffer.from('<html>'))).status).toBe(400);
    expect((await send(id, jpeg(600_000))).status).toBe(400);
    expect((await send(id, jpeg(), '?width=-1&height=5')).status).toBe(400);
    for (const person of ['cleaner', 'rep'] as const) {
      signIn(person);
      expect((await send(id, jpeg())).status).toBe(404);
    }
    signIn('shopper');
    expect((await send(id, jpeg())).status).toBe(403);
    signIn('second');
    expect(await (await send(id, jpeg())).json()).toEqual({ status: 'saved' });
  });
});
