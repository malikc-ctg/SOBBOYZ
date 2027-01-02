'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/content/api';
import type { LibraryFile } from '@/lib/content/library';
import { useUploads } from './uploads';
import { useApi, useMissingPreviews } from './useApi';

interface Found {
  files: LibraryFile[];
  total: number;
}

/** The files matching a search, page by page. New uploads appear by themselves. */
export function useLibrary(filter: { q?: string; stage?: string; kind?: string }) {
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value) as [string, string][]).toString();
  const { data, error, loading, reload, setData } = useApi<Found>(`/assets?${query}`);
  const { arrived } = useUploads();
  const [loadingMore, setLoadingMore] = useState(false);
  const shown = useRef(query);
  shown.current = query;

  const change = useCallback(
    (files: (current: LibraryFile[]) => LibraryFile[], removed = 0) =>
      setData((current) => current && { files: files(current.files), total: current.total - removed }),
    [setData]
  );

  // New files join at the top; whatever is already on screen stays where it is.
  const seen = useRef(arrived);
  useEffect(() => {
    if (seen.current === arrived) return;
    seen.current = arrived;
    api<Found>(`/assets?${query}`)
      .then((first) => {
        if (shown.current !== query) return;
        const isNew = new Set(first.files.map((file) => file.id));
        setData((current) => ({
          total: first.total,
          files: [...first.files, ...(current?.files ?? []).filter((file) => !isNew.has(file.id))],
        }));
      })
      .catch(() => {});
  }, [arrived, query, setData]);

  useMissingPreviews(data?.files, (id) => {
    api<Found>(`/assets?ids=${id}`)
      .then((made) => change((files) => files.map((file) => (file.id === id ? (made.files[0] ?? file) : file))))
      .catch(() => {});
  });

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await api<Found>(`/assets?${query}&offset=${data?.files.length ?? 0}`);
      // The search may have changed while this page was on its way.
      if (shown.current === query) {
        change((files) => [...files, ...next.files.filter((file) => !files.some((other) => other.id === file.id))]);
      }
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    setLoadingMore(false);
  };

  return useMemo(
    () => ({
      files: data?.files ?? null,
      total: data?.total ?? 0,
      error,
      loading,
      loadingMore,
      loadMore,
      reload,
      /** Shows a changed file. Permission belongs to the job, so its other files change along. */
      replace: (file: LibraryFile) =>
        change((files) =>
          files.map((other) => {
            if (other.id === file.id) return file;
            return file.job_id && other.job_id === file.job_id ? { ...other, consent: file.consent } : other;
          })
        ),
      remove: (id: string) => change((files) => files.filter((other) => other.id !== id), 1),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, error, loading, loadingMore, query]
  );
}
