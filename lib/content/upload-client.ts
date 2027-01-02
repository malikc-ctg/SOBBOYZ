/**
 * Browser side of a resumable upload: the file goes straight to storage in parts.
 *
 * Nothing about progress is kept in the browser. Choosing the same file again,
 * on any device, asks the server which parts storage already holds and sends
 * only the rest.
 */
import { expectedPartBytes, type Stage } from './files';

const SIGN_BATCH = 6;
const STALL_MS = 60_000;

export class UploadError extends Error {
  constructor(
    message: string,
    public status = 0,
    public missingParts?: number[]
  ) {
    super(message);
    this.name = 'UploadError';
  }
}

export type PutPart = (
  url: string,
  body: Blob,
  options: { signal: AbortSignal; onProgress: (sentBytes: number) => void }
) => Promise<void>;

export interface UploadOptions {
  file: File;
  jobId?: string | null;
  stage?: Stage;
  tags?: string[];
  signal?: AbortSignal;
  onStart?: (assetId: string, resumed: boolean) => void;
  onProgress?: (uploadedBytes: number) => void;
  concurrency?: number;
  maxAttempts?: number;
  fetcher?: typeof fetch;
  putPart?: PutPart;
  sleep?: (ms: number) => Promise<void>;
}

const aborted = () => new DOMException('Upload stopped', 'AbortError');

const MIB = 1024 * 1024;

/**
 * Identifies a file by its size and three samples of its content. The name and
 * date are left out: phones change both each time the same file is picked.
 */
export async function fingerprintFile(file: Blob): Promise<string> {
  const size = file.size;
  const samples =
    size <= 3 * MIB ? [file] : [0, Math.floor((size - MIB) / 2), size - MIB].map((start) => file.slice(start, start + MIB));
  const bytes = await new Blob([`${size}:`, ...samples]).arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** XMLHttpRequest, because fetch cannot report how much of a part has been sent. */
export const putWithXhr: PutPart = (url, body, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(aborted());
    const xhr = new XMLHttpRequest();
    let stall: ReturnType<typeof setTimeout>;
    // A phone changing networks can leave a request hanging forever.
    const watch = () => {
      clearTimeout(stall);
      stall = setTimeout(() => xhr.abort(), STALL_MS);
    };
    const stop = () => xhr.abort();
    const done = (error?: Error) => {
      clearTimeout(stall);
      signal.removeEventListener('abort', stop);
      if (error) reject(error);
      else resolve();
    };
    xhr.upload.onprogress = (event) => {
      watch();
      onProgress(event.loaded);
    };
    xhr.onload = () =>
      done(xhr.status >= 200 && xhr.status < 300 ? undefined : new UploadError('Storage refused a part', xhr.status));
    xhr.onerror = () => done(new UploadError('Could not reach file storage'));
    xhr.onabort = () => done(signal.aborted ? aborted() : new UploadError('The connection stalled'));
    signal.addEventListener('abort', stop);
    xhr.open('PUT', url);
    watch();
    xhr.send(body);
  });

/** Failures worth another attempt: no response, a server error, a timeout or a rate limit. */
function isTemporary(error: unknown): boolean {
  if (!(error instanceof UploadError)) return false;
  return error.status === 0 || error.status >= 500 || error.status === 408 || error.status === 429;
}

function waitUntilOnline(signal: AbortSignal): Promise<void> {
  if (typeof window === 'undefined' || navigator.onLine !== false) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('online', done);
      signal.removeEventListener('abort', done);
      resolve();
    };
    window.addEventListener('online', done);
    signal.addEventListener('abort', done);
  });
}

export async function uploadFile(options: UploadOptions): Promise<{ assetId: string }> {
  const {
    file,
    jobId = null,
    stage,
    tags,
    concurrency = 3,
    maxAttempts = 8,
    fetcher = (...args: Parameters<typeof fetch>) => fetch(...args),
    putPart = putWithXhr,
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = options;

  // Aborted by the caller, or by the first part that fails for good.
  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  if (options.signal?.aborted) stop();
  options.signal?.addEventListener('abort', stop);

  const checkStopped = () => {
    if (signal.aborted) throw aborted();
  };

  async function retry<T>(work: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      checkStopped();
      try {
        return await work();
      } catch (error) {
        checkStopped();
        if (!isTemporary(error) || attempt >= maxAttempts) throw error;
        await sleep(Math.min(1000 * 2 ** (attempt - 1), 30_000));
        await waitUntilOnline(signal);
      }
    }
  }

  async function api<T>(path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal,
      });
    } catch {
      checkStopped();
      throw new UploadError('No connection to the server');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const fallback = response.status === 401 ? 'Sign in again to continue' : 'The server refused the upload';
      throw new UploadError(data.error || fallback, response.status, data.missingParts);
    }
    return data as T;
  }

  try {
    const fingerprint = await fingerprintFile(file);
    const start = await retry(() =>
      api<{
        assetId: string;
        status: string;
        partSize: number;
        partCount: number;
        uploadedParts: number[];
        resumed: boolean;
      }>('/api/content/uploads', { filename: file.name, size: file.size, fingerprint, jobId, stage, tags })
    );
    const { assetId, partSize, partCount } = start;
    options.onStart?.(assetId, start.resumed);
    if (start.status === 'ready') {
      options.onProgress?.(file.size);
      return { assetId };
    }

    const base = `/api/content/uploads/${assetId}`;
    const bytesOf = (n: number) => expectedPartBytes(file.size, partSize, n);
    const stored = new Set(start.uploadedParts);
    const inFlight = new Map<number, number>();
    const report = () => {
      let total = 0;
      stored.forEach((n) => (total += bytesOf(n)));
      inFlight.forEach((sent) => (total += sent));
      options.onProgress?.(Math.min(total, file.size));
    };
    report();

    let queue: number[] = [];
    for (let n = 1; n <= partCount; n++) if (!stored.has(n)) queue.push(n);

    // Links are fetched in small batches and used once, so none is ever stale.
    const links = new Map<number, string>();
    let signing: Promise<void> | null = null;
    const linkFor = async (n: number): Promise<string> => {
      while (!links.has(n)) {
        signing ??= api<{ urls: Record<string, string> }>(`${base}/parts`, {
          partNumbers: [n, ...queue.slice(0, SIGN_BATCH - 1)],
        })
          .then(({ urls }) => {
            for (const [number, url] of Object.entries(urls)) links.set(Number(number), url);
          })
          .finally(() => (signing = null));
        await signing;
      }
      const url = links.get(n)!;
      links.delete(n);
      return url;
    };

    const sendPart = async (n: number) => {
      const from = (n - 1) * partSize;
      await retry(async () => {
        const url = await linkFor(n);
        try {
          await putPart(url, file.slice(from, from + bytesOf(n)), {
            signal,
            onProgress: (sent) => {
              inFlight.set(n, sent);
              report();
            },
          });
        } catch (error) {
          inFlight.delete(n);
          report();
          // An expired link is refused with 403; the next attempt gets a new one.
          if (error instanceof UploadError && error.status === 403) throw new UploadError(error.message);
          throw error;
        }
      });
      inFlight.delete(n);
      stored.add(n);
      report();
    };

    const sendQueue = async () => {
      const worker = async () => {
        for (let n = queue.shift(); n !== undefined; n = queue.shift()) await sendPart(n);
      };
      const workers = Array.from({ length: Math.min(concurrency, queue.length) }, worker);
      try {
        await Promise.all(workers);
      } catch (error) {
        controller.abort();
        await Promise.allSettled(workers);
        throw error;
      }
    };

    for (let round = 1; ; round++) {
      await sendQueue();
      try {
        await retry(() => api(`${base}/complete`));
        return { assetId };
      } catch (error) {
        const missing = error instanceof UploadError ? error.missingParts : undefined;
        if (!missing?.length || round >= 3) throw error;
        missing.forEach((n) => stored.delete(n));
        queue = [...missing];
        report();
      }
    }
  } finally {
    options.signal?.removeEventListener('abort', stop);
  }
}
