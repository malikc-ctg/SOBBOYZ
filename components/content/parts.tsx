'use client';

/** Small pieces every content screen uses. */
import { useState } from 'react';
import { AlertCircle, Film, Image as ImageIcon, LockKeyhole } from 'lucide-react';
import { STAGE_NAMES, type Stage } from '@/lib/content/files';
import type { LibraryFile } from '@/lib/content/library';
import { byPlatform, platformName, type PostStatus } from '@/lib/content/post-rules';
import { STATUS, formatLength, type Tone } from '@/lib/content/status';
import { cn } from '@/lib/utils';

const MARKS: Record<string, string> = {
  instagram:
    'M7 1h10a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6V7a6 6 0 0 1 6-6Zm0 2.2A3.8 3.8 0 0 0 3.2 7v10A3.8 3.8 0 0 0 7 20.8h10a3.8 3.8 0 0 0 3.8-3.8V7A3.8 3.8 0 0 0 17 3.2H7Zm5 3.1a5.7 5.7 0 1 1 0 11.4 5.7 5.7 0 0 1 0-11.4Zm0 2.2a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm6-3.9a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z',
  facebook:
    'M9.1 23.7v-8H6.6V12h2.5v-1.6c0-4.1 1.8-6 5.8-6 .8 0 2.1.2 2.6.3v3.4h-1.4c-2 0-2.7.7-2.7 2.6V12h3.9l-.7 3.7h-3.2V24A12 12 0 1 0 9.1 23.7Z',
  tiktok:
    'M12.5 0h3.9c.1 1.5.6 3.1 1.8 4.2 1.1 1.1 2.7 1.6 4.2 1.8v4c-1.4 0-2.9-.3-4.2-.9-.6-.3-1.1-.6-1.6-1v8.8c-.1 1.4-.5 2.8-1.4 3.9A7.3 7.3 0 0 1 9.3 24a7.2 7.2 0 0 1-7.7-6.7 7.4 7.4 0 0 1 8.7-8v4.4c-1-.3-2.2-.2-3 .4-.6.4-1.1 1-1.4 1.7-.2.5-.1 1.1-.1 1.6.2 1.7 1.8 3 3.5 2.9 1.1 0 2.2-.7 2.8-1.6.2-.4.4-.7.4-1.1V0Z',
  youtube:
    'M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12c0 2 .1 4 .5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.8.5-3.8.5-5.8s-.1-4-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z',
};

export function PlatformIcon({ platform, className }: { platform: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden className={cn('h-3.5 w-3.5 shrink-0', className)}>
      <path d={MARKS[platform] ?? 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z'} />
    </svg>
  );
}

/** The platforms of a post as icons, with their names for screen readers and on hover. */
export function Platforms({ of, className }: { of: { platform: string }[]; className?: string }) {
  const platforms = [...of].sort(byPlatform).map(({ platform }) => platform);
  const names = platforms.map(platformName).join(', ');
  return (
    <span title={names} className="inline-flex items-center gap-1.5">
      <span className="sr-only">{names}</span>
      {platforms.map((platform, index) => (
        <PlatformIcon key={index} platform={platform} className={className} />
      ))}
    </span>
  );
}

// Written as [.dark_&] because the app's Tailwind setup does not apply "dark:" classes.
const TONES: Record<Tone, string> = {
  quiet: 'border-border bg-muted text-muted-foreground',
  todo: 'border-amber-600/35 bg-amber-500/15 text-amber-900 [.dark_&]:text-amber-200',
  busy: 'border-sky-600/35 bg-sky-500/15 text-sky-900 [.dark_&]:text-sky-200',
  good: 'border-emerald-600/35 bg-emerald-500/15 text-emerald-900 [.dark_&]:text-emerald-200',
  bad: 'border-red-600/40 bg-red-500/15 text-red-900 [.dark_&]:text-red-200',
};

export function Tag({ tone = 'quiet', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusTag({ status, className }: { status: PostStatus; className?: string }) {
  return (
    <Tag tone={STATUS[status].tone} className={className}>
      {STATUS[status].label}
    </Tag>
  );
}

/** A message about something wrong, readable in every theme. */
export function Problem({
  children,
  action,
  className,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-sm', TONES.bad, className)}
    >
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-48">{children}</div>
      {action}
    </div>
  );
}

export function PageTitle({
  title,
  children,
  actions,
}: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
        {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Section({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn('min-w-0 space-y-3', className)} aria-label={title}>
      <div className="flex min-h-6 flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-base font-bold">{title}</h2>
        {aside && <div className="text-xs text-muted-foreground">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground',
        className
      )}
    >
      {children}
    </div>
  );
}

/** A picture, or an icon when there is none (yet). Fills its parent. */
export function Picture({
  src,
  kind = 'video',
  alt = '',
  className,
}: {
  src: string | null;
  kind?: 'video' | 'image';
  alt?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const Icon = kind === 'video' ? Film : ImageIcon;
  if (!src || broken === src) {
    return (
      <span className={cn('flex h-full w-full items-center justify-center bg-muted text-muted-foreground', className)}>
        <Icon className="h-1/4 max-h-8 min-h-4 w-1/4 min-w-4 max-w-8" aria-hidden />
      </span>
    );
  }
  return (
    // Private one-hour links: the image optimizer would only copy and re-serve them.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(src)}
      className={cn('h-full w-full object-cover', className)}
    />
  );
}

/** Text on top of a picture. */
export function Overlay({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-white',
        className
      )}
    >
      {children}
    </span>
  );
}

export const describeJob = (file: Pick<LibraryFile, 'job_number' | 'customer_name'>) =>
  file.job_number ? [file.job_number, file.customer_name].filter(Boolean).join(' · ') : 'No job';

/** One file of the library as a portrait card. `chosen` turns it into an on/off choice. */
export function FileCard({
  file,
  chosen,
  mark,
  onClick,
}: {
  file: LibraryFile;
  chosen?: boolean;
  /** Shown on a chosen card, for example its place in the order. */
  mark?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chosen}
      className={cn(
        'group w-full min-w-0 overflow-hidden rounded-xl border bg-card text-left transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        chosen ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/60'
      )}
    >
      <span className="relative block aspect-[3/4] overflow-hidden bg-muted">
        <Picture src={file.preview_url} kind={file.kind} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        <span className="absolute inset-x-1.5 top-1.5 flex items-start justify-between gap-1">
          {file.stage === 'other' ? <span /> : <Overlay>{STAGE_NAMES[file.stage as Stage]}</Overlay>}
          {chosen && (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
              {mark ?? '✓'}
            </span>
          )}
        </span>
        <span className="absolute inset-x-1.5 bottom-1.5 flex flex-wrap-reverse items-end justify-between gap-1">
          {file.job_id && !file.consent ? (
            <Overlay>
              <LockKeyhole className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">No permission</span>
            </Overlay>
          ) : (
            <span />
          )}
          {file.duration_ms !== null && <Overlay className="tabular-nums">{formatLength(file.duration_ms)}</Overlay>}
        </span>
      </span>
      <span className="block space-y-0.5 p-2.5">
        <span className="block truncate text-xs font-semibold" title={file.original_filename}>
          {file.original_filename}
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">{describeJob(file)}</span>
      </span>
    </button>
  );
}

export const FILE_GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';
