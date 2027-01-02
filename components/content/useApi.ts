'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/content/api';
import { savePreview } from '@/lib/content/previews';
import type { LibraryFile } from '@/lib/content/library';

/** Reads `path` of the content API. While it reloads, the previous answer stays on screen. */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = ++latest.current;
    setLoading(true);
    try {
      const answer = await api<T>(path);
      if (call !== latest.current) return;
      setData(answer);
      setError(null);
    } catch (problem) {
      if (call === latest.current) setError((problem as Error).message);
    }
    if (call === latest.current) setLoading(false);
  }, [path]);

  useEffect(() => {
    void reload();
    return () => {
      // Answers that arrive after this are for a screen that is gone.
      latest.current++;
    };
  }, [reload]);

  return { data, error, loading, reload, setData };
}

/** Catches up with Zernio in the background, and calls `onNews` when that brought something in. */
export function useSync(onNews: () => void): void {
  const news = useRef(onNews);
  news.current = onNews;
  useEffect(() => {
    let current = true;
    api<{ ran: boolean }>('/sync', { method: 'POST' })
      .then(({ ran }) => ran && current && news.current())
      // The screens show the last known state and say how old it is.
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
}

const tried = new Set<string>();

/** Makes missing previews, one after the other, with whatever this browser can open. */
export function useMissingPreviews(files: LibraryFile[] | undefined, onMade: (id: string) => void): void {
  const latest = useRef({ files, onMade });
  latest.current = { files, onMade };
  const here = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  useEffect(() => {
    if (busy.current) return;
    const next = () =>
      here.current ? latest.current.files?.find((file) => !file.preview_url && !tried.has(file.id)) : undefined;
    const work = async () => {
      busy.current = true;
      for (let file = next(); file; file = next()) {
        const { id } = file;
        tried.add(id);
        await savePreview(file).then(
          () => here.current && latest.current.onMade(id),
          () => {}
        );
      }
      busy.current = false;
    };
    void work();
  }, [files]);
}
