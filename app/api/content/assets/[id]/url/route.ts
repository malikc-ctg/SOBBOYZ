import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, NOT_FOUND, STORAGE_MISSING, isContentStaff } from '@/lib/content/access';
import { findAsset } from '@/lib/content/assets';
import { isStorageConfigured, signDownload } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

/** Sends the caller to a one-hour link for the original; ?download=1 saves it. */
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const asset = await findAsset(await createServiceClient(), params.id);
  if (!asset || asset.status !== 'ready') return NOT_FOUND();
  if (!isContentStaff(auth.role) && asset.uploaded_by !== auth.id) return NOT_FOUND();

  const download = new URL(request.url).searchParams.get('download') === '1';
  const url = await signDownload(asset.object_key, asset.original_filename, download);
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
