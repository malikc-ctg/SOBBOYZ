import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, failure, isContentStaff, isId } from '@/lib/content/access';
import { STAGES, type Stage } from '@/lib/content/files';
import { searchLibrary } from '@/lib/content/library';

export const dynamic = 'force-dynamic';

/** Finds finished files, newest first: all of them for staff, their own for cleaners. */
export async function GET(request: Request) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;

  const params = new URL(request.url).searchParams;
  const jobId = params.get('jobId');
  const stage = params.get('stage');
  const kind = params.get('kind');
  const ids = params.get('ids')?.split(',');
  if (
    (jobId && !isId(jobId)) ||
    (stage && !STAGES.includes(stage as Stage)) ||
    (kind && kind !== 'video' && kind !== 'image') ||
    (ids && (ids.length > 200 || !ids.every(isId)))
  ) {
    return NextResponse.json({ error: 'Invalid search' }, { status: 400 });
  }

  const staff = isContentStaff(auth.role);
  try {
    const { files, total } = await searchLibrary(await createServiceClient(), {
      text: params.get('q')?.slice(0, 200),
      stage,
      kind,
      jobId,
      ids,
      uploadedBy: staff ? undefined : auth.id,
      limit: ids ? 200 : 60,
      offset: Math.max(0, Number(params.get('offset')) || 0),
    });
    return NextResponse.json({
      files: staff ? files : files.map((file) => ({ ...file, customer_name: null, uploader_name: null })),
      total,
    });
  } catch (error) {
    return failure(error, 'Could not load the library');
  }
}
