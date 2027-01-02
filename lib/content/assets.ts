/** Server-side steps of an upload: reading the row and finishing or discarding it. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { isId } from './access';
import { expectedPartBytes, partCount } from './files';
import { completeUpload, isUploadGone, listParts, objectSize, type UploadedPart } from './r2';

export interface MediaAsset {
  id: string;
  object_key: string;
  original_filename: string;
  size_bytes: number;
  status: 'uploading' | 'ready' | 'aborted' | 'deleted';
  upload_id: string;
  part_size: number;
  uploaded_by: string | null;
  thumb_key: string | null;
}

export const ASSET_COLUMNS =
  'id, object_key, original_filename, size_bytes, status, upload_id, part_size, uploaded_by, thumb_key';

export async function findAsset(service: SupabaseClient, id: string): Promise<MediaAsset | null> {
  if (!isId(id)) return null;
  const { data } = await service.from('media_assets').select(ASSET_COLUMNS).eq('id', id).maybeSingle();
  return (data as MediaAsset) ?? null;
}

/** Parts already stored with exactly the right size; anything else gets re-sent. */
export function goodParts(asset: MediaAsset, parts: UploadedPart[]): UploadedPart[] {
  return parts.filter(
    (p) =>
      p.partNumber >= 1 &&
      p.partNumber <= partCount(asset.size_bytes, asset.part_size) &&
      p.size === expectedPartBytes(asset.size_bytes, asset.part_size, p.partNumber)
  );
}

export async function markReady(service: SupabaseClient, id: string): Promise<void> {
  const { error } = await service
    .from('media_assets')
    .update({ status: 'ready', completed_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'uploading');
  if (error) throw error;
}

export async function markAborted(service: SupabaseClient, id: string): Promise<void> {
  const { error } = await service
    .from('media_assets')
    .update({ status: 'aborted' })
    .eq('id', id)
    .eq('status', 'uploading');
  if (error) throw error;
}

export type FinishResult =
  | { status: 'ready' }
  | { status: 'incomplete'; missingParts: number[] }
  | { status: 'gone' };

/**
 * Joins the parts into the final object, after checking that every part is there
 * with the right size. Safe to repeat: a lost response to an earlier attempt
 * ends in the same 'ready' answer.
 */
export async function finishUpload(service: SupabaseClient, asset: MediaAsset): Promise<FinishResult> {
  try {
    const parts = goodParts(asset, await listParts(asset.object_key, asset.upload_id));
    const have = new Set(parts.map((p) => p.partNumber));
    const missingParts: number[] = [];
    for (let n = 1; n <= partCount(asset.size_bytes, asset.part_size); n++) {
      if (!have.has(n)) missingParts.push(n);
    }
    if (missingParts.length) return { status: 'incomplete', missingParts };
    await completeUpload(asset.object_key, asset.upload_id, parts);
  } catch (error) {
    if (!isUploadGone(error)) throw error;
  }

  // The object's stored size is the proof, whether this call or an earlier one completed it.
  if ((await objectSize(asset.object_key)) !== asset.size_bytes) return { status: 'gone' };
  await markReady(service, asset.id);
  return { status: 'ready' };
}
