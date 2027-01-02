'use client';

/** Uploads keep running while staff move between screens: the provider lives in the shells of the admin and cleaner apps. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Pause, Play, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ACCEPTED_EXTENSIONS, fileType, formatBytes, type Stage } from '@/lib/content/files';
import { savePreview } from '@/lib/content/previews';
import { uploadFile } from '@/lib/content/upload-client';
import { cn } from '@/lib/utils';

export interface UploadDetails {
  jobId: string | null;
  stage: Stage;
  tags: string[];
}

interface Item {
  key: string;
  file: File;
  details: UploadDetails;
  status: 'waiting' | 'uploading' | 'paused' | 'failed' | 'done';
  uploaded: number;
  resumed?: boolean;
  assetId?: string;
  error?: string;
}

interface Uploads {
  items: Item[];
  /** Grows by one whenever a file has arrived in the library. */
  arrived: number;
  add: (files: File[], details: UploadDetails) => void;
  pause: (item: Item) => void;
  resume: (item: Item) => void;
  cancel: (item: Item) => void;
  clearDone: () => void;
}

const UploadsContext = createContext<Uploads | null>(null);

export function useUploads(): Uploads {
  const uploads = useContext(UploadsContext);
  if (!uploads) throw new Error('useUploads needs an UploadProvider above it');
  return uploads;
}

/** Keeps the files the library takes and names the others. */
export function usable(files: FileList | null): File[] {
  const all = Array.from(files ?? []);
  const refused = all.filter((file) => !fileType(file.name));
  if (refused.length) {
    toast.error(`Not uploaded: ${refused.map((file) => file.name).join(', ')}`, {
      description: `The library takes ${ACCEPTED_EXTENSIONS.join(', ')}.`,
    });
  }
  return all.filter((file) => fileType(file.name));
}

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [arrived, setArrived] = useState(0);
  const running = useRef<{ key: string; controller: AbortController } | null>(null);

  const patch = useCallback((key: string, change: Partial<Item>) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }, []);

  // One file at a time, so a slow connection finishes something.
  useEffect(() => {
    if (running.current) return;
    const next = items.find((item) => item.status === 'waiting');
    if (!next) return;

    const controller = new AbortController();
    running.current = { key: next.key, controller };
    patch(next.key, { status: 'uploading', error: undefined });

    uploadFile({
      file: next.file,
      ...next.details,
      signal: controller.signal,
      onStart: (assetId, resumed) =>
        setItems((current) =>
          current
            // The same file chosen again goes on with the same upload, in place of its earlier entry.
            .filter((item) => item.key === next.key || item.assetId !== assetId || item.status === 'done')
            .map((item) => (item.key === next.key ? { ...item, assetId, resumed } : item))
        ),
      onProgress: (uploaded) => patch(next.key, { uploaded }),
    })
      .then(({ assetId }) => {
        running.current = null;
        patch(next.key, { status: 'done', uploaded: next.file.size });
        const arrive = () => setArrived((count) => count + 1);
        // Without a preview now, the first computer that can open the file makes it.
        savePreview({ id: assetId, kind: fileType(next.file.name)?.kind ?? 'video', file: next.file }).then(arrive, arrive);
      })
      .catch((error: Error) => {
        running.current = null;
        // Pause and cancel already set the state they want.
        if (error.name !== 'AbortError') patch(next.key, { status: 'failed', error: error.message });
        else setItems((current) => [...current]);
      });
  }, [items, patch]);

  useEffect(() => () => running.current?.controller.abort(), []);

  const busy = items.some((item) => item.status === 'uploading' || item.status === 'waiting');

  // Keep the screen on and warn before leaving while files are still going up.
  useEffect(() => {
    if (!busy) return;
    let lock: { release: () => Promise<void> } | null = null;
    let finished = false;
    const keepAwake = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await (navigator as any).wakeLock?.request('screen');
        if (finished) await lock?.release();
      } catch {
        // The browser may refuse, for example on low battery.
      }
    };
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    void keepAwake();
    document.addEventListener('visibilitychange', keepAwake);
    window.addEventListener('beforeunload', warn);
    return () => {
      finished = true;
      void lock?.release().catch(() => {});
      document.removeEventListener('visibilitychange', keepAwake);
      window.removeEventListener('beforeunload', warn);
    };
  }, [busy]);

  const uploads = useMemo<Uploads>(() => {
    const interrupt = (key: string) => {
      if (running.current?.key === key) running.current.controller.abort();
    };
    return {
      items,
      arrived,
      add: (files, details) =>
        setItems((current) => [
          ...current,
          ...files.map((file) => ({
            key: `${Date.now()}-${Math.random()}`,
            file,
            details,
            status: 'waiting' as const,
            uploaded: 0,
          })),
        ]),
      pause: (item) => {
        patch(item.key, { status: 'paused' });
        interrupt(item.key);
      },
      resume: (item) => patch(item.key, { status: 'waiting' }),
      cancel: (item) => {
        interrupt(item.key);
        setItems((current) => current.filter((other) => other.key !== item.key));
        if (item.assetId && item.status !== 'done') {
          void fetch(`/api/content/uploads/${item.assetId}`, { method: 'DELETE' }).catch(() => {});
        }
      },
      clearDone: () => setItems((current) => current.filter((item) => item.status !== 'done')),
    };
  }, [items, arrived, patch]);

  return <UploadsContext.Provider value={uploads}>{children}</UploadsContext.Provider>;
}

const percentOf = (item: Item) => Math.floor((item.uploaded / item.file.size) * 100) || 0;

function describe(item: Item): string {
  if (item.status === 'done') return 'Uploaded';
  if (item.status === 'waiting') return 'Waiting';
  if (item.status === 'paused') return `Paused at ${percentOf(item)}%`;
  if (item.status === 'failed') return item.error || 'Failed';
  return `${item.resumed ? 'Resuming' : 'Uploading'} ${percentOf(item)}% of ${formatBytes(item.file.size)}`;
}

/** Every file of this visit with its progress. */
function UploadList({ className }: { className?: string }) {
  const { items, pause, resume, cancel } = useUploads();
  return (
    <ul className={cn('divide-y divide-border', className)}>
      {items.map((item) => (
        <li key={item.key} className="space-y-2 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{item.file.name}</p>
              <p className="text-xs text-muted-foreground" data-testid="upload-status">
                {describe(item)}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              {(item.status === 'uploading' || item.status === 'waiting') && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-11 w-11"
                  aria-label={`Pause ${item.file.name}`}
                  onClick={() => pause(item)}
                >
                  <Pause />
                </Button>
              )}
              {(item.status === 'paused' || item.status === 'failed') && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-11 w-11"
                  aria-label={`Resume ${item.file.name}`}
                  onClick={() => resume(item)}
                >
                  <Play />
                </Button>
              )}
              {item.status === 'done' ? (
                <CheckCircle2 className="m-3 h-5 w-5 text-emerald-600 [.dark_&]:text-emerald-400" aria-hidden />
              ) : (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-11 w-11"
                  aria-label={`Cancel ${item.file.name}`}
                  onClick={() => cancel(item)}
                >
                  <X />
                </Button>
              )}
            </div>
          </div>
          {item.status !== 'done' && <Progress value={percentOf(item)} aria-label={`Progress of ${item.file.name}`} />}
        </li>
      ))}
    </ul>
  );
}

/** Floats over the screens for as long as there are uploads to show. */
export function UploadTray({ className }: { className?: string }) {
  const { items, clearDone } = useUploads();
  const [open, setOpen] = useState(true);
  if (!items.length) return null;

  const left = items.filter((item) => item.status !== 'done');
  const size = items.reduce((sum, item) => sum + item.file.size, 0);
  const sent = items.reduce((sum, item) => sum + item.uploaded, 0);
  const title = left.length
    ? `${left.length} ${left.length === 1 ? 'file' : 'files'} to go, ${Math.floor((sent / size) * 100) || 0}%`
    : `${items.length} ${items.length === 1 ? 'file' : 'files'} uploaded`;

  return (
    <section
      aria-label="Uploads"
      className={cn(
        'os-glass-popover fixed inset-x-2 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg md:inset-x-auto md:bottom-4 md:right-4 md:w-96',
        // Above the buttons at the lower edge of a screen that has them.
        '[body:has(.bottom-bar)_&]:bottom-[calc(8.75rem+env(safe-area-inset-bottom))] md:[body:has(.bottom-bar)_&]:bottom-20',
        className
      )}
    >
      <div className="flex items-center gap-1 pl-4 pr-1">
        <p className="min-w-0 flex-1 truncate text-sm font-bold" aria-live="polite">
          {title}
        </p>
        {left.length === 0 && (
          <Button type="button" variant="ghost" className="h-11" onClick={clearDone}>
            Clear
          </Button>
        )}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-11 w-11"
          aria-expanded={open}
          aria-label={open ? 'Hide the list of uploads' : 'Show the list of uploads'}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown /> : <ChevronUp />}
        </Button>
      </div>
      {open && <UploadList className="max-h-[40dvh] overflow-y-auto border-t border-border pl-4 pr-1" />}
    </section>
  );
}
