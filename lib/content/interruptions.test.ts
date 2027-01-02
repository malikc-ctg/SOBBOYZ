/**
 * What is left when the server stops, or somebody else acts, in the middle of
 * something. Each test goes through every single step of the work.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => import('./testing/steps'));
vi.mock('@/lib/content/r2', () => import('./testing/storage'));
const sendEmail = vi.hoisted(() => vi.fn(async () => ({ success: true })));
vi.mock('@/lib/resend', () => ({ sendEmail }));
vi.mock('timers/promises', () => ({ setTimeout: async () => {} }));

import { DELETE as deletePost, PATCH as savePost } from '@/app/api/content/posts/[id]/route';
import { PATCH as changeFile } from '@/app/api/content/assets/[id]/route';
import { connectWebhook } from './zernio';
import {
  allow,
  approve,
  cronRun,
  doIt,
  draft,
  everywhere,
  goOut,
  receive,
  resetAll,
  sql,
  startZernio,
  stored,
  zernio,
  type Draft,
} from './testing/scene';
import { JOBS, call } from './testing/server';
import { meanwhile, momentsOf, stopAt } from './testing/steps';

beforeAll(startZernio);
afterAll(() => zernio.stop());
beforeEach(async () => {
  await resetAll();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const LONG = 60_000;
/** A sending that shows no progress for this long counts as cut off. */
const elevenMinutesLater = () =>
  sql(`update content_posts set sending_started_at = sending_started_at - interval '11 minutes' where status = 'sending'`);
const allowed = async () =>
  (await sql('select allowed from job_media_consent where job_id = $1', [JOBS.allowed]))[0].allowed as boolean;

describe('the server stops halfway', () => {
  it('finishes an approval later, with exactly one post', { timeout: LONG }, async () => {
    const example = await draft();
    const moments = await momentsOf(() => approve(example));
    const ends = new Set<string>();
    for (const moment of moments) {
      await resetAll();
      const post = await draft();
      await stopAt(() => approve(post), moment);
      await elevenMinutesLater();
      await cronRun();
      const { status } = await stored(post.id);
      ends.add(status);
      // Either the approval was never recorded, or it went through completely.
      expect({ moment, status, sent: zernio.posts.length }).toEqual({ moment, status, sent: status === 'scheduled' ? 1 : 0 });
    }
    expect(Array.from(ends).sort()).toEqual(['draft', 'scheduled']);
  });

  it('leaves no post waiting once a client said no', { timeout: LONG }, async () => {
    const scene = async () => {
      for (const caption of ['One', 'Two', 'Three']) await approve(await draft({ caption }));
    };
    await scene();
    for (const moment of await momentsOf(() => allow(JOBS.allowed, false))) {
      await resetAll();
      await scene();
      await stopAt(() => allow(JOBS.allowed, false), moment);
      await cronRun();
      expect({ moment, waiting: zernio.posts.length }).toEqual({ moment, waiting: (await allowed()) ? 3 : 0 });
    }
  });

  it('never keeps the second failure of a post to itself', { timeout: LONG }, async () => {
    const scene = async () => {
      await resetAll();
      const post = await draft({ platforms: everywhere });
      await approve(post);
      await goOut(['tiktok']);
      await cronRun();
      sendEmail.mockClear();
      return post;
    };
    const example = await scene();
    for (const moment of await momentsOf(() => doIt(example.id, 'try_again'))) {
      const post = await scene();
      await stopAt(() => doIt(post.id, 'try_again'), moment);
      if (!zernio.count('POST /posts/:id/retries')) continue;
      zernio.publish(zernio.posts[0].id, ['tiktok']);
      await cronRun();
      expect({ moment, emails: sendEmail.mock.calls.length }).toEqual({ moment, emails: 1 });
    }
  });
});

describe('something else happens during an approval', () => {
  const others: Record<string, (post: Draft) => Promise<unknown>> = {
    'an edit': (post) =>
      call(savePost, { method: 'PATCH', id: post.id, body: { version: 1, content: { ...post.content, caption: 'Edited' } } }),
    'a second approval': approve,
    'the daily check': cronRun,
    'taking it back': (post) => doIt(post.id, 'take_back'),
    'deleting it': (post) => call(deletePost, { method: 'DELETE', id: post.id }),
    'a live update': async () => {
      if (zernio.posts[0]) await receive(zernio.webhookFor('post.scheduled', zernio.posts[0].id));
    },
  };

  it.each(Object.keys(others))('%s: what goes out is what was approved, once', { timeout: LONG }, async (name) => {
    const example = await draft();
    for (const moment of await momentsOf(() => approve(example))) {
      await resetAll();
      await connectWebhook('http://app.test/api/webhooks/zernio');
      const post = await draft();
      await meanwhile(
        () => approve(post),
        moment,
        () => others[name](post)
      );
      const rows = await sql('select caption, status, zernio_post_id from content_posts');
      const waiting = rows.filter((row) => row.status === 'scheduled');
      expect({ moment, rows: rows.length }).toEqual({ moment, rows: rows.length ? 1 : 0 });
      expect({ moment, sent: zernio.posts.map(({ id, content }) => [id, content]) }).toEqual({
        moment,
        sent: waiting.map((row) => [row.zernio_post_id, 'Before and after']),
      });
      for (const row of waiting) expect(row.caption).toBe('Before and after');
    }
  });

  it('a client saying no: nothing is left waiting, without any later check', { timeout: LONG }, async () => {
    const example = await draft();
    for (const moment of await momentsOf(() => approve(example))) {
      await resetAll();
      const post = await draft();
      await meanwhile(
        () => approve(post),
        moment,
        () => allow(JOBS.allowed, false)
      );
      const { status } = await stored(post.id);
      expect({ moment, waiting: zernio.posts.length, open: ['draft', 'failed'].includes(status) }).toEqual({
        moment,
        waiting: 0,
        open: true,
      });
    }
  });

  it('a file moving to a job without permission: nothing is left waiting', { timeout: LONG }, async () => {
    const example = await draft();
    for (const moment of await momentsOf(() => approve(example))) {
      await resetAll();
      const post = await draft();
      const [file] = post.content.media_ids;
      const move = () => call(changeFile, { method: 'PATCH', id: file, body: { jobId: JOBS.silent } });
      await meanwhile(() => approve(post), moment, move);
      const [{ job_id }] = await sql('select job_id from media_assets where id = $1', [file]);
      expect({ moment, waiting: zernio.posts.length }).toEqual({ moment, waiting: job_id === JOBS.allowed ? 1 : 0 });
    }
  });
});
