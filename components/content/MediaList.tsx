'use client';

import { useEffect, useState } from 'react';
import { Download, Film, Image as ImageIcon } from 'lucide-react';
import { formatBytes } from '@/lib/content/files';

interface Asset {
  id: string;
  original_filename: string;
  kind: 'video' | 'image';
  size_bytes: number;
  created_at: string;
  job?: { job_number: string } | null;
}

/** Finished uploads. Previews and search arrive with the library milestone. */
export function MediaList({ jobId, refreshKey = 0 }: { jobId?: string; refreshKey?: number }) {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    fetch(`/api/content/assets${jobId ? `?jobId=${jobId}` : ''}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load the library');
        if (current) {
          setAssets(data.assets);
          setError('');
        }
      })
      .catch((failure: Error) => current && setError(failure.message));
    return () => {
      current = false;
    };
  }, [jobId, refreshKey]);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!assets) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!assets.length) return <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {assets.map((asset) => {
        const Icon = asset.kind === 'video' ? Film : ImageIcon;
        const href = `/api/content/assets/${asset.id}/url`;
        return (
          <li key={asset.id} className="overflow-hidden rounded-xl border border-border bg-card">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex aspect-[4/5] items-center justify-center bg-muted hover:bg-accent"
              aria-label={`Open ${asset.original_filename}`}
            >
              <Icon className="h-10 w-10 text-muted-foreground" />
            </a>
            <div className="space-y-1 p-2">
              <p className="truncate text-xs font-semibold" title={asset.original_filename}>
                {asset.original_filename}
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="truncate">
                  {formatBytes(asset.size_bytes)} · {new Date(asset.created_at).toLocaleDateString()}
                  {asset.job ? ` · ${asset.job.job_number}` : ''}
                </span>
                <a href={`${href}?download=1`} aria-label={`Download ${asset.original_filename}`}>
                  <Download className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
