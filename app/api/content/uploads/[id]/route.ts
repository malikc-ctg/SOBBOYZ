import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, NOT_FOUND, STORAGE_MISSING } from '@/lib/content/access';
import { findAsset, markAborted } from '@/lib/content/assets';
import { abortUpload, isStorageConfigured } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

/** Cancels an unfinished upload. Finished originals cannot be removed here. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const service = await createServiceClient();
  const asset = await findAsset(service, params.id);
  if (!asset || (asset.uploaded_by !== auth.id && auth.role !== 'admin')) return NOT_FOUND();
  if (asset.status === 'ready') {
    return NextResponse.json({ error: 'This file has already been uploaded' }, { status: 409 });
  }

  try {
    await abortUpload(asset.object_key, asset.upload_id);
    await markAborted(service, asset.id);
    return NextResponse.json({ status: 'aborted' });
  } catch (error) {
    console.error('Could not cancel upload', error);
    return NextResponse.json({ error: 'Could not cancel the upload' }, { status: 502 });
  }
}
