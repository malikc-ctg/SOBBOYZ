import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, NOT_FOUND, STORAGE_MISSING, failure } from '@/lib/content/access';
import { findAsset } from '@/lib/content/assets';
import { isStorageConfigured, putPreview } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

const MAX_PREVIEW_BYTES = 500 * 1024;

const Measures = z.object({
  width: z.coerce.number().int().positive().max(100_000),
  height: z.coerce.number().int().positive().max(100_000),
  // Photos have no duration.
  durationMs: z.coerce
    .number()
    .int()
    .positive()
    .max(24 * 60 * 60_000)
    .optional(),
});

/**
 * Saves the small picture the browser made of a file, and the file's measures. Only
 * once per file, and only for its uploader or an admin: nobody checks that it shows the file.
 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const measures = Measures.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  const jpeg = Buffer.from(await request.arrayBuffer());
  const isJpeg = jpeg[0] === 0xff && jpeg[1] === 0xd8 && jpeg[2] === 0xff;
  if (!measures.success || !isJpeg || jpeg.length > MAX_PREVIEW_BYTES) {
    return NextResponse.json({ error: 'Invalid preview' }, { status: 400 });
  }

  try {
    const service = await createServiceClient();
    const asset = await findAsset(service, params.id);
    if (!asset || asset.status !== 'ready') return NOT_FOUND();
    if (auth.role !== 'admin' && asset.uploaded_by !== auth.id) return NOT_FOUND();
    if (asset.thumb_key) return NextResponse.json({ status: 'kept' });

    const key = `thumbs/${asset.id}.jpg`;
    await putPreview(key, jpeg);
    const { error } = await service
      .from('media_assets')
      .update({
        thumb_key: key,
        width: measures.data.width,
        height: measures.data.height,
        duration_ms: measures.data.durationMs ?? null,
      })
      .eq('id', asset.id)
      .eq('status', 'ready');
    if (error) throw error;
    return NextResponse.json({ status: 'saved' });
  } catch (error) {
    return failure(error, 'Could not save the preview');
  }
}
