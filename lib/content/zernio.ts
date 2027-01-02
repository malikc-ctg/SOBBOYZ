/**
 * Zernio's REST API (v2). Nothing else in the app talks to it. Server only.
 * Reference: https://docs.zernio.com
 */
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { request as httpRequest } from 'http';
import { request as httpsRequest } from 'https';
import type { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { setTimeout as sleep } from 'timers/promises';

const ANSWER_MS = 30_000;
const STALL_MS = 60_000;
/** Far more than we ever have. Only there to end a list that never does. */
const MAX_PAGES = 200;
const SIGNATURE_MAX_AGE_SECONDS = 300;

// ZERNIO_API_URL points local testing at a stand-in.
const base = () => process.env.ZERNIO_API_URL || 'https://api.zernio.com/v2';

export function isZernioConfigured(): boolean {
  return Boolean(process.env.ZERNIO_API_KEY);
}

export class ZernioError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 when no answer arrived. */
    readonly status = 0,
    readonly code = 'no_answer',
    readonly details: Record<string, any> = {}
  ) {
    super(message);
    this.name = 'ZernioError';
  }

  /** True when the request may have worked anyway, or may work if it is repeated. */
  get uncertain(): boolean {
    return (
      this.status === 0 ||
      this.status >= 500 ||
      this.status === 408 ||
      this.status === 429 ||
      this.code.startsWith('idempotency_')
    );
  }
}

interface CallOptions {
  query?: Record<string, string | undefined>;
  body?: unknown;
  /** Makes repeating a create safe: Zernio answers a repeat with the first result. */
  key?: string;
  tries?: number;
}

async function call<T>(method: string, path: string, options: CallOptions = {}): Promise<T> {
  const url = new URL(base() + path);
  for (const [name, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.set(name, value);
  }
  for (let attempt = 1; ; attempt++) {
    let error: ZernioError;
    let wait = 500 * 2 ** attempt;
    try {
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${process.env.ZERNIO_API_KEY}`,
          ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(options.key ? { 'Idempotency-Key': options.key } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(ANSWER_MS),
        cache: 'no-store',
      });
      const data = await response.json();
      if (response.ok) return data as T;
      const problem = data?.error ?? {};
      const issues = (problem.issues ?? []).map((issue: { message: string }) => issue.message);
      error = new ZernioError(
        [problem.message ?? `Error ${response.status}`, ...issues].join(' '),
        response.status,
        problem.code ?? 'unknown',
        problem.details ?? {}
      );
      wait = Number(response.headers.get('retry-after')) * 1000 || wait;
    } catch {
      error = new ZernioError('Zernio did not answer');
    }
    if (!error.uncertain || attempt >= (options.tries ?? 3)) throw error;
    await sleep(Math.min(wait, 10_000));
  }
}

/** Every row of a list. A page can be short or empty, even the first one, and still not be the last. */
async function pages<T>(path: string, query: CallOptions['query']): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const answer = await call<{ data: T[]; pagination: { nextCursor?: string | null; hasMore: boolean } }>('GET', path, {
      query: { ...query, limit: '100', cursor },
    });
    rows.push(...answer.data);
    if (!answer.pagination.hasMore || !answer.pagination.nextCursor) return rows;
    cursor = answer.pagination.nextCursor;
  }
  throw new ZernioError('Zernio lists more than the app can read');
}

// ---------------------------------------------------------------- accounts

export interface ZernioAccount {
  id: string;
  platform: string;
  username: string | null;
  displayName: string | null;
  profilePicture: string | null;
  status: string;
  isEnabled?: boolean;
  needsReconnection?: boolean;
}

export const listAccounts = () => pages<ZernioAccount>('/accounts', {});

export const isUsable = (account: ZernioAccount) =>
  account.status === 'connected' && account.isEnabled !== false && !account.needsReconnection;

// ---------------------------------------------------------------- posts

export interface ZernioLeg {
  platform: string;
  accountId: string;
  status: 'pending' | 'processing' | 'uploading' | 'published' | 'failed' | 'cancelled';
  publishedAt: string | null;
  platformPostId: string | null;
  platformPostUrl: string | null;
  removedFromPlatformAt?: string | null;
  error: { message: string } | null;
}

export interface ZernioPost {
  id: string;
  status: string;
  title: string | null;
  content: string | null;
  externalId: string | null;
  scheduledFor: string | null;
  mediaItems: { type: string | null; thumbnail?: string | null; url?: string | null }[];
  platforms: ZernioLeg[];
}

export const getPost = (id: string) => call<ZernioPost>('GET', `/posts/${encodeURIComponent(id)}`);

export async function findPostByExternalId(externalId: string): Promise<ZernioPost | null> {
  const [post] = await pages<ZernioPost>('/posts', { externalId });
  return post ?? null;
}

/** Posts by their scheduled time, oldest first. */
export const listPosts = (from: Date, to: Date) =>
  pages<ZernioPost>('/posts', {
    fromDate: from.toISOString(),
    toDate: to.toISOString(),
    sort: 'scheduled-asc',
  });

/** What Zernio would refuse about a post, without creating anything. */
export async function findRefusals(post: unknown): Promise<string[]> {
  const answer = await call<{ issues: { severity: string; message: string }[] }>('POST', '/posts/validations', {
    body: post,
  });
  return answer.issues.filter((issue) => issue.severity === 'error').map((issue) => issue.message);
}

export const createPost = (post: unknown, key: string) => call<ZernioPost>('POST', '/posts', { body: post, key });

/** Cancels a post that has not gone out. Fine to repeat: it may already be gone. */
export async function deletePost(id: string): Promise<void> {
  try {
    await call('DELETE', `/posts/${encodeURIComponent(id)}`);
  } catch (error) {
    if (!(error instanceof ZernioError && error.status === 404)) throw error;
  }
}

/** Sends the platforms that failed again. Tried once: a repeat could start a second round. */
export const retryPost = (id: string) => call('POST', `/posts/${encodeURIComponent(id)}/retries`, { body: {}, tries: 1 });

// ---------------------------------------------------------------- files

function put(url: string, contentType: string, size: number, body: Readable): Promise<void> {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    // fetch would send a stream without its length, which signed upload links refuse.
    const request = (target.protocol === 'http:' ? httpRequest : httpsRequest)(
      target,
      { method: 'PUT', headers: { 'Content-Type': contentType, 'Content-Length': size } },
      (response) => {
        const status = response.statusCode ?? 0;
        response.resume();
        response.on('end', () =>
          status >= 200 && status < 300 ? resolve() : reject(new ZernioError('Zernio refused the file', 502))
        );
      }
    );
    request.setTimeout(STALL_MS, () => request.destroy(new Error('The transfer stalled')));
    pipeline(body, request).catch(() => reject(new ZernioError('The file could not be sent to Zernio')));
  });
}

/** Copies a file to Zernio and returns its link there. `open` is called once per attempt. */
export async function sendFile(file: {
  filename: string;
  contentType: string;
  size: number;
  open: () => Promise<Readable>;
}): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    try {
      const upload = await call<{ id: string; uploadUrl: string; url: string }>('POST', '/media/uploads', {
        body: { filename: file.filename, contentType: file.contentType, size: file.size },
        key: randomUUID(),
      });
      await put(upload.uploadUrl, file.contentType, file.size, await file.open());
      await call('POST', `/media/uploads/${encodeURIComponent(upload.id)}/complete`);
      return upload.url;
    } catch (error) {
      if (!(error instanceof ZernioError && error.uncertain) || attempt >= 2) throw error;
    }
  }
}

// ---------------------------------------------------------------- results

export interface ZernioMetricRow {
  /** Null for a post made outside Zernio. */
  postId: string | null;
  accountId: string;
  platform: string;
  platformPostId: string | null;
  platformPostUrl: string | null;
  publishedAt: string | null;
  lastSyncedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'unavailable';
  metrics: Record<string, number | null>;
  post?: { content: string | null; thumbnailUrl: string | null } | null;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** One row per post and platform, including posts made outside Zernio. At most 366 days. */
export const listMetrics = (accountIds: string[], from: Date, to: Date) =>
  pages<ZernioMetricRow>('/metrics/posts', {
    accountId: accountIds.join(','),
    include: 'post',
    sort: 'published-desc',
    fromDate: day(from),
    toDate: day(to),
  });

// ---------------------------------------------------------------- live updates

const EVENTS = [
  'post.scheduled',
  'post.published',
  'post.failed',
  'post.partial',
  'post.cancelled',
  'post.platform.published',
  'post.platform.failed',
  'post.platform.deleted',
  'post.tiktok.url_resolved',
];

/** Made from the API key, so there is no second secret to copy around. */
const webhookSecret = () => createHmac('sha256', process.env.ZERNIO_API_KEY!).update('sea-of-blue-webhook').digest('hex');

interface ZernioWebhook {
  id: string;
  url: string;
  isActive: boolean;
}

const findWebhook = async (url: string) => (await pages<ZernioWebhook>('/webhooks', {})).find((webhook) => webhook.url === url);

export const hasWebhook = async (url: string) => Boolean((await findWebhook(url))?.isActive);

/** Registers our address, or repairs the registration it already has. */
export async function connectWebhook(url: string): Promise<void> {
  const settings = { name: 'Sea of Blue app', url, events: EVENTS, secret: webhookSecret(), isActive: true };
  const existing = await findWebhook(url);
  if (existing) await call('PATCH', `/webhooks/${encodeURIComponent(existing.id)}`, { body: settings });
  else await call('POST', '/webhooks', { body: settings, key: randomUUID() });
}

/** Checks the Standard Webhooks signature: proof that the message came from Zernio, recently. */
export function verifyZernioWebhook(headers: Headers, rawBody: string): boolean {
  if (!isZernioConfigured()) return false;
  const id = headers.get('webhook-id');
  const timestamp = headers.get('webhook-timestamp');
  const signatures = headers.get('webhook-signature');
  if (!id || !timestamp || !signatures) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!(age <= SIGNATURE_MAX_AGE_SECONDS)) return false;

  const expected = createHmac('sha256', webhookSecret()).update(`${id}.${timestamp}.${rawBody}`).digest();
  return signatures.split(' ').some((signature) => {
    const [version, value] = signature.split(',');
    const given = Buffer.from(value ?? '', 'base64');
    return version === 'v1' && given.length === expected.length && timingSafeEqual(given, expected);
  });
}
