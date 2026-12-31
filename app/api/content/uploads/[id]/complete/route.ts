import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, NOT_FOUND, STORAGE_MISSING } from '@/lib/content/access';
import { findAsset, finishUpload, markAborted } from '@/lib/content/assets';
import { isStorageConfigured } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

/** Finishes the caller's upload. The server checks the stored parts itself. */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const service = await createServiceClient();
  const asset = await findAsset(service, params.id);
  if (!asset || asset.uploaded_by !== auth.id) return NOT_FOUND();
  if (asset.status === 'ready') return NextResponse.json({ status: 'ready' });
  if (asset.status !== 'uploading') {
    return NextResponse.json({ error: 'This upload was cancelled' }, { status: 410 });
  }

  try {
    const result = await finishUpload(service, asset);
    if (result.status === 'incomplete') {
      return NextResponse.json(
        { error: 'Some parts are missing', missingParts: result.missingParts },
        { status: 409 }
      );
    }
    if (result.status === 'gone') {
      await markAborted(service, asset.id);
      return NextResponse.json({ error: 'The upload expired. Upload the file again.' }, { status: 410 });
    }
    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: 'content.upload_completed',
      entityType: 'media_asset',
      entityId: asset.id,
    });
    return NextResponse.json({ status: 'ready' });
  } catch (error) {
    console.error('Could not finish upload', error);
    return NextResponse.json({ error: 'Could not finish the upload' }, { status: 502 });
  }
}
