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

export default function GlobalError({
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
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          backgroundColor: '#0A2E4E',
          color: '#F4EFE3',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '440px',
            width: '100%',
            textAlign: 'center',
            padding: '32px 28px',
            backgroundColor: '#071F36',
            border: '1px solid rgba(244, 239, 227, 0.18)',
          }}
        >
          <h1 style={{ fontSize: '22px', margin: '0 0 12px', color: '#FFFFFF' }}>
            Sea of Blue
          </h1>
          <p style={{ fontSize: '15px', lineHeight: 1.6, margin: '0 0 20px', color: '#C9D8E8' }}>
            Sorry, this page had trouble loading. Please reload the page or call/text us at{' '}
            <a
              href="tel:+14374751622"
              style={{ color: '#FFFFFF', fontWeight: 600, textDecoration: 'underline' }}
            >
              437-475-1622
            </a>
            .
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: '10px 18px',
                backgroundColor: '#F4EFE3',
                color: '#0A2E4E',
                border: 'none',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 18px',
                backgroundColor: 'transparent',
                color: '#F4EFE3',
                border: '1px solid rgba(244, 239, 227, 0.45)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
