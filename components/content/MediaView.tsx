'use client';

import { forwardRef, useState } from 'react';
import type { LibraryFile } from '@/lib/content/library';
import { cn } from '@/lib/utils';
import { Picture } from './parts';

/** Plays a video or shows a photo of the library, in the quality it was uploaded. */
export const MediaView = forwardRef<
  HTMLVideoElement,
  { file: Pick<LibraryFile, 'id' | 'kind' | 'original_filename' | 'preview_url'>; className?: string; onPlay?: () => void }
>(function MediaView({ file, className, onPlay }, ref) {
  const [unplayable, setUnplayable] = useState<string | null>(null);
  const href = `/api/content/assets/${file.id}/url`;

  if (unplayable === file.id) {
    return (
      <div
        className={cn('flex flex-col items-center justify-center gap-2 bg-black p-6 text-center text-sm text-white', className)}
      >
        <p>This browser cannot open {file.original_filename}.</p>
        <a href={`${href}?download=1`} className="font-semibold underline underline-offset-4">
          Download it instead
        </a>
      </div>
    );
  }
  if (file.kind === 'image') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={file.id}
        src={href}
        alt={file.original_filename}
        onError={() => setUnplayable(file.id)}
        className={cn('bg-black object-contain', className)}
      />
    );
  }
  return (
    <video
      key={file.id}
      ref={ref}
      src={href}
      poster={file.preview_url ?? undefined}
      controls
      playsInline
      preload="metadata"
      aria-label={file.original_filename}
      onPlay={onPlay}
      onError={() => setUnplayable(file.id)}
      className={cn('bg-black object-contain', className)}
    />
  );
});

/**
 * A file as a still, read from the original: a photo, or the picture of a video `at`
 * a moment. For deciding what goes out, because a preview is made by the uploader's
 * browser and nobody checks it.
 */
export function Still({ file, at }: { file: Pick<LibraryFile, 'id' | 'kind' | 'original_filename'>; at?: number | null }) {
  const [broken, setBroken] = useState(false);
  const href = `/api/content/assets/${file.id}/url`;
  if (broken) return <Picture src={null} kind={file.kind} />;
  return file.kind === 'image' ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={href}
      alt={file.original_filename}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className="h-full w-full bg-black object-contain"
    />
  ) : (
    <video
      // Without a time, iPhones show nothing before the video plays.
      src={`${href}#t=${Math.max(at ?? 0, 1) / 1000}`}
      aria-label={file.original_filename}
      muted
      playsInline
      preload="metadata"
      onError={() => setBroken(true)}
      className="h-full w-full bg-black object-contain"
    />
  );
}
