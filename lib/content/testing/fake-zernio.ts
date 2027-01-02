/**
 * For tests: a stand-in for Zernio's API v2 that follows its documented
 * behaviour, remembers what it was asked to do, and can misbehave on request,
 * for example by doing the work and then losing the answer.
 *
 * It only uses syntax Node can run directly, so it also serves a local server:
 *   node lib/content/testing/fake-zernio.ts 4010
 */
import { createHash, createHmac, randomBytes } from 'crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http';
import { pathToFileURL } from 'url';

type Json = Record<string, any>;

/** lost: does the work, then hangs up. A number: refuses with that status before doing anything. */
type Trouble = 'lost' | number;

class Refusal extends Error {
  status: number;
  code: string;
  details: Json;
  constructor(status: number, code: string, message: string, details: Json = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const newId = () => randomBytes(12).toString('hex');

export const ACCOUNTS = [
  { id: 'acc-instagram', platform: 'instagram', username: 'seaofblue_test' },
  { id: 'acc-facebook', platform: 'facebook', username: 'Sea of Blue Test' },
  { id: 'acc-tiktok', platform: 'tiktok', username: 'seaofblue_test' },
  { id: 'acc-youtube', platform: 'youtube', username: 'Sea of Blue Test' },
].map((account) => ({ ...account, displayName: null, profilePicture: null, status: 'connected', isEnabled: true }));

export class FakeZernio {
  posts: Json[] = [];
  metrics: Json[] = [];
  webhooks: Json[] = [];
  accounts: Json[] = structuredClone(ACCOUNTS);
  uploads = new Map<string, Json>();
  /** Every request, for example "POST /posts". */
  log: string[] = [];
  /** Messages the validator answers with. */
  refusals: string[] = [];
  url = '';
  private answers = new Map<string, { body: string; status: number; data: unknown }>();
  private troubles: { route: string; trouble: Trouble }[] = [];
  private server: Server | undefined;

  async start(port = 0): Promise<string> {
    this.server = createServer((request, response) => void this.handle(request, response));
    await new Promise<void>((resolve) => this.server!.listen(port, '127.0.0.1', resolve));
    const address = this.server.address();
    this.url = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : port}`;
    return `${this.url}/v2`;
  }

  async stop() {
    this.server?.closeAllConnections();
    await new Promise((resolve) => this.server?.close(resolve));
  }

  reset() {
    this.posts = [];
    this.metrics = [];
    this.webhooks = [];
    this.accounts = structuredClone(ACCOUNTS);
    this.uploads.clear();
    this.log = [];
    this.refusals = [];
    this.answers.clear();
    this.troubles = [];
  }

  /** The next `times` requests to a route go wrong. */
  trouble(route: string, trouble: Trouble, times = 1) {
    for (let i = 0; i < times; i++) this.troubles.push({ route, trouble });
  }

  count = (route: string) => this.log.filter((entry) => entry === route).length;

  /** What the platforms would do at the posting time. */
  publish(id: string, failing: string[] = []): Json {
    const post = this.find(id);
    for (const leg of post.platforms) {
      if (leg.status === 'published') continue;
      const failed = failing.includes(leg.platform);
      leg.status = failed ? 'failed' : 'published';
      leg.error = failed ? { message: 'The platform refused the video', category: 'platform', source: 'platform' } : null;
      leg.publishedAt = failed ? null : new Date().toISOString();
      leg.platformPostId = failed ? null : `${leg.platform}-${post.id}`;
      leg.platformPostUrl = failed ? null : `https://${leg.platform}.test/${post.id}`;
    }
    const out = post.platforms.filter((leg: Json) => leg.status === 'published').length;
    post.status = out === post.platforms.length ? 'published' : out ? 'partial' : 'failed';
    return post;
  }

  /** The request Zernio would send to the registered webhook. */
  webhookFor(type: string, id: string, sentAt = Date.now()): { headers: Record<string, string>; body: string } {
    const body = JSON.stringify({
      id: newId(),
      type,
      apiVersion: 2,
      createdAt: new Date(sentAt).toISOString(),
      data: { object: { id, type: 'post' } },
    });
    const stamp = String(Math.floor(sentAt / 1000));
    const signature = createHmac('sha256', this.webhooks[0].secret).update(`msg-1.${stamp}.${body}`).digest('base64');
    return {
      headers: { 'webhook-id': 'msg-1', 'webhook-timestamp': stamp, 'webhook-signature': `v1,${signature}` },
      body,
    };
  }

  private find(id: string): Json {
    const post = this.posts.find((one) => one.id === id);
    if (!post) throw new Refusal(404, 'not_found', 'Post not found');
    return post;
  }

  private async handle(request: IncomingMessage, response: ServerResponse) {
    const url = new URL(request.url ?? '/', this.url || 'http://localhost');
    const path = url.pathname.replace(/^\/v2/, '');
    const method = request.method ?? 'GET';
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const raw = Buffer.concat(chunks);
    const route = `${method} ${path.replace(/\/[0-9a-f]{24}(?=\/|$)/g, '/:id')}`;
    this.log.push(route);

    const index = this.troubles.findIndex((one) => one.route === route);
    const [trouble] = index < 0 ? [] : this.troubles.splice(index, 1);
    let status = 200;
    let data: unknown;
    try {
      if (typeof trouble?.trouble === 'number') throw new Refusal(trouble.trouble, 'trouble', 'Something went wrong');
      if (path.startsWith('/_control')) data = this.control(path, raw.toString());
      else if (path.startsWith('/_upload/')) data = this.receive(path, request, raw);
      else {
        if (!request.headers.authorization?.startsWith('Bearer ')) throw new Refusal(401, 'unauthorized', 'No API key');
        ({ status, data } = this.once(request, method, path, url.searchParams, raw.toString()));
      }
    } catch (error) {
      const refusal = error instanceof Refusal ? error : new Refusal(500, 'internal', String(error));
      status = refusal.status;
      data = { error: { code: refusal.code, type: 'error', message: refusal.message, details: refusal.details } };
    }
    if (trouble?.trouble === 'lost') return void request.socket.destroy();
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
  }

  /** Repeats the first answer for a repeated idempotency key, and refuses the key with another body. */
  private once(request: IncomingMessage, method: string, path: string, query: URLSearchParams, body: string) {
    const needsKey = method === 'POST' && ['/posts', '/media/uploads', '/webhooks'].includes(path);
    const given = request.headers['idempotency-key'];
    if (needsKey && !given) throw new Refusal(400, 'idempotency_key_required', 'Send an Idempotency-Key');
    const key = `${path} ${given}`;
    const before = needsKey ? this.answers.get(key) : undefined;
    if (before && before.body !== body) throw new Refusal(422, 'idempotency_key_reused', 'Key used with another body');
    if (before) return before;
    const answer = { body, ...this.route(method, path, query, body ? JSON.parse(body) : {}) };
    if (needsKey) this.answers.set(key, answer);
    return answer;
  }

  private route(method: string, path: string, query: URLSearchParams, body: Json): { status: number; data: unknown } {
    const [, resource, id, action] = path.split('/');
    const ok = (data: unknown, status = 200) => ({ status, data: structuredClone(data) });
    // Filters after cutting the page, as Zernio may: a page can be short or empty and still not be the last.
    const list = (rows: Json[], keep: (row: Json) => boolean = () => true) => {
      const limit = Number(query.get('limit') ?? 50);
      if (!(limit >= 1 && limit <= 100)) throw new Refusal(400, 'invalid_request', 'limit goes from 1 to 100');
      const start = Number(query.get('cursor') ?? 0);
      const hasMore = start + limit < rows.length;
      const data = rows.slice(start, start + limit).filter(keep);
      return ok({ data, pagination: { nextCursor: hasMore ? String(start + limit) : null, hasMore } });
    };
    const between = (at: string | null) =>
      (!query.get('fromDate') || (at ?? '') >= query.get('fromDate')!) &&
      (!query.get('toDate') || (at ?? '').slice(0, query.get('toDate')!.length) <= query.get('toDate')!);

    if (path === '/accounts') return list(this.accounts);

    if (path === '/webhooks' && method === 'GET') return list(this.webhooks.map(({ secret: _secret, ...rest }) => rest));
    if (path === '/webhooks') {
      this.webhooks.push({ id: newId(), ...body });
      return ok(this.webhooks.at(-1), 201);
    }
    if (resource === 'webhooks' && method === 'PATCH') {
      return ok(Object.assign(this.webhooks.find((one) => one.id === id)!, body));
    }

    if (path === '/media/uploads') {
      if (/heic|dng/.test(body.contentType)) throw new Refusal(400, 'unsupported_media', 'File type not supported');
      const upload = { id: newId(), ...body, done: false, sha256: null };
      this.uploads.set(upload.id, upload);
      return ok({ id: upload.id, uploadUrl: `${this.url}/_upload/${upload.id}`, url: `${this.url}/files/${upload.id}` }, 201);
    }
    if (resource === 'media' && path.endsWith('/complete')) {
      const upload = this.uploads.get(path.split('/')[3]);
      if (!upload?.sha256) throw new Refusal(409, 'upload_incomplete', 'The file has not arrived');
      upload.done = true;
      return ok({ id: upload.id, url: `${this.url}/files/${upload.id}`, status: 'completed' });
    }

    if (path === '/posts/validations') {
      const issues = this.refusals.map((message) => ({ severity: 'error', platform: null, message }));
      return ok({ valid: !issues.length, issues, destinations: [] });
    }
    if (path === '/posts' && method === 'GET') {
      const wanted = query.get('externalId');
      return list(this.posts, (post) => (!wanted || post.externalId === wanted) && between(post.scheduledFor));
    }
    if (path === '/posts') return this.create(body);
    if (path === '/metrics/posts') {
      const accounts = (query.get('accountId') ?? '').split(',');
      return list(this.metrics, (row) => accounts.includes(row.accountId) && between(row.publishedAt));
    }

    const post = this.find(id);
    if (action === 'retries') {
      const failed = post.platforms.filter((leg: Json) => leg.status === 'failed');
      if (!failed.length) throw new Refusal(409, 'invalid_state', 'No platform of this post failed');
      for (const leg of failed) Object.assign(leg, { status: 'pending', error: null });
      post.status = 'publishing';
      return ok(post, 202);
    }
    if (method === 'DELETE') {
      if (post.status === 'published' || post.status === 'partial') {
        throw new Refusal(409, 'already_published', 'The post is already published');
      }
      this.posts = this.posts.filter((one) => one !== post);
      return ok({ id, deleted: true });
    }
    return ok(post);
  }

  private create(body: Json) {
    for (const item of body.mediaItems) {
      const upload = this.uploads.get(item.url.split('/').pop());
      if (!upload?.done) throw new Refusal(400, 'media_not_found', 'The file was not uploaded');
    }
    const accounts = body.platforms
      .map((leg: Json) => leg.accountId)
      .sort()
      .join();
    const twin = this.posts.find(
      (post) =>
        post.content === body.content &&
        post.platforms
          .map((leg: Json) => leg.accountId)
          .sort()
          .join() === accounts
    );
    if (twin) throw new Refusal(409, 'duplicate_content', 'Posted before', { existingPostId: twin.id });

    const now = Boolean(body.publishNow) || Date.parse(body.scheduledFor) <= Date.now();
    const post = {
      id: newId(),
      status: now ? 'publishing' : 'scheduled',
      title: body.title ?? null,
      content: body.content ?? null,
      externalId: body.externalId ?? null,
      scheduledFor: body.scheduledFor ?? new Date().toISOString(),
      mediaItems: body.mediaItems,
      platforms: body.platforms.map((leg: Json) => ({
        ...leg,
        status: 'pending',
        publishedAt: null,
        platformPostId: null,
        platformPostUrl: null,
        error: null,
      })),
    };
    this.posts.push(post);
    return { status: now ? 202 : 201, data: structuredClone(post) };
  }

  private receive(path: string, request: IncomingMessage, raw: Buffer) {
    const upload = this.uploads.get(path.split('/')[2]);
    if (!upload) throw new Refusal(403, 'expired', 'Unknown upload');
    // A signed link only takes exactly what it was signed for.
    if (Number(request.headers['content-length']) !== upload.size || raw.length !== upload.size) {
      throw new Refusal(400, 'wrong_length', 'Wrong length');
    }
    if (request.headers['content-type'] !== upload.contentType) throw new Refusal(403, 'wrong_type', 'Wrong type');
    upload.sha256 = createHash('sha256').update(raw).digest('hex');
    return {};
  }

  /** Lets a browser test steer the server: /_control/publish?, /_control/trouble, /_control/state. */
  private control(path: string, body: string): unknown {
    const given: Json = body ? JSON.parse(body) : {};
    if (path === '/_control/publish') return this.publish(given.id, given.failing);
    if (path === '/_control/trouble') this.trouble(given.route, given.trouble, given.times);
    if (path === '/_control/webhook') return this.webhookFor(given.type, given.id);
    if (path === '/_control/set') Object.assign(this, given);
    return { posts: this.posts, uploads: Array.from(this.uploads.values()), webhooks: this.webhooks, log: this.log };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void new FakeZernio().start(Number(process.argv[2] ?? 4010)).then((url) => console.log(`Stand-in Zernio at ${url}`));
}
