import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, NOT_FOUND, STORAGE_MISSING } from '@/lib/content/access';
import { findAsset } from '@/lib/content/assets';
import { MAX_PARTS_PER_SIGN, partCount } from '@/lib/content/files';
import { isStorageConfigured, signPart } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

const Body = z.object({
  partNumbers: z.array(z.number().int().positive()).min(1).max(MAX_PARTS_PER_SIGN),
});

/** Short-lived links for sending parts of the caller's own unfinished upload. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid part numbers' }, { status: 400 });

  const asset = await findAsset(await createServiceClient(), params.id);
  if (!asset || asset.uploaded_by !== auth.id) return NOT_FOUND();
  if (asset.status !== 'uploading') {
    return NextResponse.json({ error: 'This upload is already closed' }, { status: 409 });
  }
  const total = partCount(asset.size_bytes, asset.part_size);
  if (parsed.data.partNumbers.some((n) => n > total)) {
    return NextResponse.json({ error: 'Invalid part numbers' }, { status: 400 });
  }

  const urls: Record<number, string> = {};
  await Promise.all(
    parsed.data.partNumbers.map(async (n) => {
      urls[n] = await signPart(asset.object_key, asset.upload_id, n);
    })
  );
  return NextResponse.json({ urls });
}
