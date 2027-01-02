'use client';

import { forwardRef, useState } from 'react';
import type { LibraryFile } from '@/lib/content/library';
import { cn } from '@/lib/utils';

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
