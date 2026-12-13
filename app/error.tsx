'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

function isChunkLoadError(error: Error): boolean {
  const name = error?.name ?? '';
  const message = error?.message ?? '';
  return (
    name === 'ChunkLoadError' ||
    /ChunkLoadError/i.test(message) ||
    /Loading chunk/i.test(message) ||
    /Loading CSS chunk/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message)
  );
}

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (isChunkLoadError(error)) {
      try {
        const key = `sob_chunk_reload:${window.location.pathname}`;
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
          return;
        }
      } catch {
        // Ignore storage errors to avoid reload loops
      }
    }
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-lg">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Sorry, this page had trouble loading
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Please reload the page or call/text us at{' '}
          <a
            href="tel:+14374751622"
            className="font-semibold text-blue-600 dark:text-blue-400 underline"
          >
            437-475-1622
          </a>
          .
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  );
}
