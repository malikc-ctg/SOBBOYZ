'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatBytes } from '@/lib/content/files';
import { uploadFile } from '@/lib/content/upload-client';

interface Item {
  key: string;
  file: File;
  status: 'waiting' | 'uploading' | 'paused' | 'failed' | 'done';
  uploaded: number;
  resumed?: boolean;
  assetId?: string;
  error?: string;
}

export function MediaUploader({ jobId, onUploaded }: { jobId?: string; onUploaded?: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const running = useRef<{ key: string; controller: AbortController } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const uploadedCallback = useRef(onUploaded);
  uploadedCallback.current = onUploaded;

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
      jobId,
      signal: controller.signal,
      onStart: (assetId, resumed) => patch(next.key, { assetId, resumed }),
      onProgress: (uploaded) => patch(next.key, { uploaded }),
    })
      .then(() => {
        running.current = null;
        patch(next.key, { status: 'done', uploaded: next.file.size });
        uploadedCallback.current?.();
      })
      .catch((error: Error) => {
        running.current = null;
        // Pause and cancel already set the state they want.
        if (error.name !== 'AbortError') patch(next.key, { status: 'failed', error: error.message });
        else setItems((current) => [...current]);
      });
  }, [items, jobId, patch]);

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

  const addFiles = (files: FileList | null) => {
    const added: Item[] = Array.from(files ?? []).map((file) => ({
      key: `${Date.now()}-${Math.random()}`,
      file,
      status: 'waiting',
      uploaded: 0,
    }));
    setItems((current) => [...current, ...added]);
  };

  const interrupt = (key: string) => {
    if (running.current?.key === key) running.current.controller.abort();
  };

  const pause = (item: Item) => {
    patch(item.key, { status: 'paused' });
    interrupt(item.key);
  };

  const cancel = async (item: Item) => {
    interrupt(item.key);
    setItems((current) => current.filter((other) => other.key !== item.key));
    if (item.assetId && item.status !== 'done') {
      await fetch(`/api/content/uploads/${item.assetId}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        accept="video/*,image/*"
        multiple
        className="hidden"
        data-testid="content-file-input"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = '';
        }}
      />
      <Button type="button" onClick={() => input.current?.click()}>
        <Upload className="mr-2 h-4 w-4" /> Upload videos or photos
      </Button>
      <p className="text-xs text-muted-foreground">
        If an upload is interrupted, choose the same file again and it continues where it stopped. On iPhone,
        pick from Files: the Photo Library can convert a video, which restarts the upload.
      </p>

      {items.map((item) => {
        const percent = Math.floor((item.uploaded / item.file.size) * 100) || 0;
        return (
          <div key={item.key} className="rounded-xl border border-border bg-card p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{item.file.name}</p>
                <p className="text-xs text-muted-foreground" data-testid="upload-status">
                  {item.status === 'done' && 'Uploaded'}
                  {item.status === 'waiting' && 'Waiting'}
                  {item.status === 'paused' && `Paused at ${percent}%`}
                  {item.status === 'failed' && (item.error || 'Failed')}
                  {item.status === 'uploading' &&
                    `${item.resumed ? 'Resuming' : 'Uploading'} ${percent}% of ${formatBytes(item.file.size)}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {(item.status === 'uploading' || item.status === 'waiting') && (
                  <Button type="button" size="icon" variant="ghost" aria-label="Pause" onClick={() => pause(item)}>
                    <Pause className="h-4 w-4" />
                  </Button>
                )}
                {(item.status === 'paused' || item.status === 'failed') && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Resume"
                    onClick={() => patch(item.key, { status: 'waiting' })}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                )}
                {item.status === 'done' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Button type="button" size="icon" variant="ghost" aria-label="Cancel" onClick={() => cancel(item)}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {item.status !== 'done' && <Progress value={percent} />}
          </div>
        );
      })}
    </div>
  );
}
