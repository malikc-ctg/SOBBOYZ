'use client';

import { useEffect, useRef } from 'react';
import { Download } from 'lucide-react';
import { Picture, Problem, Overlay } from '@/components/content/parts';
import { UploadList, UploadProvider, usable, useUploads } from '@/components/content/uploads';
import { useApi } from '@/components/content/useApi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { STAGE_NAMES, formatBytes, type Stage } from '@/lib/content/files';
import type { LibraryFile } from '@/lib/content/library';

const STAGES: Stage[] = ['before', 'during', 'after'];

/** Full-quality videos and photos of one job, for the cleaner who works it. */
export function JobMedia({ jobId }: { jobId: string }) {
  return (
    <UploadProvider>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold">Videos and photos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Uploader jobId={jobId} />
          <Files jobId={jobId} />
        </CardContent>
      </Card>
    </UploadProvider>
  );
}

function Uploader({ jobId }: { jobId: string }) {
  const { add } = useUploads();
  const input = useRef<HTMLInputElement>(null);
  const stage = useRef<Stage>('before');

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
          add(usable(event.target.files), { jobId, stage: stage.current, tags: [] });
          event.target.value = '';
        }}
      />
      <p className="text-sm font-medium">What did you film?</p>
      <div className="grid grid-cols-3 gap-2">
        {STAGES.map((one) => (
          <Button
            key={one}
            type="button"
            variant="outline"
            className="h-12"
            onClick={() => {
              stage.current = one;
              input.current?.click();
            }}
          >
            {STAGE_NAMES[one]}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        If an upload is interrupted, choose the same file again and it continues where it stopped. On iPhone, pick from Files: the
        Photo Library can convert a video, which restarts the upload.
      </p>
      <UploadList />
    </div>
  );
}

function Files({ jobId }: { jobId: string }) {
  const { arrived } = useUploads();
  const { data, error, reload } = useApi<{ files: LibraryFile[] }>(`/assets?jobId=${jobId}`);
  useEffect(() => {
    if (arrived) void reload();
  }, [arrived, reload]);

  if (error) return <Problem>{error}</Problem>;
  if (!data) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!data.files.length) return <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {data.files.map((file) => {
        const href = `/api/content/assets/${file.id}/url`;
        return (
          <li key={file.id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="relative block aspect-[3/4]"
              aria-label={`Open ${file.original_filename}`}
            >
              <Picture src={file.preview_url} kind={file.kind} />
              <Overlay className="absolute left-1.5 top-1.5">{STAGE_NAMES[file.stage]}</Overlay>
            </a>
            <div className="flex items-center gap-1 pl-2.5">
              <p className="min-w-0 flex-1 truncate text-xs" title={file.original_filename}>
                {file.original_filename} · {formatBytes(file.size_bytes)}
              </p>
              <a
                href={`${href}?download=1`}
                aria-label={`Download ${file.original_filename}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center"
              >
                <Download className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
