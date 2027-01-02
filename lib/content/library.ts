/** Finding footage: search, previews and what each file may be used for. Server only. */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PostFile } from './post-rules';
import { isStorageConfigured, signPreview } from './r2';

export const STAGES = ['before', 'during', 'after', 'final', 'other'] as const;
export type Stage = (typeof STAGES)[number];

export interface LibraryFile extends PostFile {
  stage: Stage;
  tags: string[];
  created_at: string;
  uploaded_by: string | null;
  uploader_name: string | null;
  job_date: string | null;
  customer_name: string | null;
  preview_url: string | null;
}

export interface LibraryFilter {
  text?: string;
  stage?: string | null;
  kind?: string | null;
  jobId?: string | null;
  uploadedBy?: string;
  ids?: string[];
  /** Finished cuts that no post uses yet. */
  unusedFinals?: boolean;
  limit?: number;
  offset?: number;
}

export async function searchLibrary(
  service: SupabaseClient,
  filter: LibraryFilter
): Promise<{ files: LibraryFile[]; total: number }> {
  if (filter.ids && !filter.ids.length) return { files: [], total: 0 };
  const { data, error } = await service.rpc('search_media_assets', {
    p_words: (filter.text ?? '').split(/\s+/).filter(Boolean).slice(0, 10),
    p_stage: filter.stage || null,
    p_kind: filter.kind || null,
    p_job_id: filter.jobId || null,
    p_uploaded_by: filter.uploadedBy ?? null,
    p_ids: filter.ids ?? null,
    p_unused_finals: filter.unusedFinals ?? false,
    p_limit: filter.limit ?? 60,
    p_offset: filter.offset ?? 0,
  });
  if (error) throw error;

  const rows = (data ?? []) as (Omit<LibraryFile, 'preview_url'> & { thumb_key: string | null; total: number })[];
  const files = await Promise.all(
    rows.map(async ({ thumb_key, total: _total, ...file }) => ({
      ...file,
      preview_url: thumb_key && isStorageConfigured() ? await signPreview(thumb_key) : null,
    }))
  );
  return { files, total: Number(rows[0]?.total ?? 0) };
}

/** Library files by id. Deleted ones are missing from the map. */
export async function filesById(service: SupabaseClient, ids: (string | null)[]): Promise<Map<string, LibraryFile>> {
  const wanted = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  const found = new Map<string, LibraryFile>();
  for (let i = 0; i < wanted.length; i += 200) {
    const { files } = await searchLibrary(service, { ids: wanted.slice(i, i + 200), limit: 200 });
    for (const file of files) found.set(file.id, file);
  }
  return found;
}

const TAG_LIMIT = 20;

/** Lower case, single spaces, no duplicates: "Oven " and "oven" are one tag. */
export const cleanTags = (tags: string[]): string[] =>
  Array.from(new Set(tags.map((tag) => tag.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 40)).filter(Boolean))).slice(
    0,
    TAG_LIMIT
  );
