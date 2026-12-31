import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, isContentStaff } from '@/lib/content/access';

export const dynamic = 'force-dynamic';

/** Newest finished files: all of them for staff, their own for cleaners. */
export async function GET(request: Request) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;

  const jobId = new URL(request.url).searchParams.get('jobId');
  if (jobId && !/^[0-9a-f-]{36}$/i.test(jobId)) {
    return NextResponse.json({ error: 'Invalid job' }, { status: 400 });
  }

  const service = await createServiceClient();
  let query = service
    .from('media_assets')
    .select('id, original_filename, kind, size_bytes, created_at, job_id, job:jobs(job_number)')
    .eq('status', 'ready')
    .order('created_at', { ascending: false })
    .limit(200);
  if (!isContentStaff(auth.role)) query = query.eq('uploaded_by', auth.id);
  if (jobId) query = query.eq('job_id', jobId);

  const { data, error } = await query;
  if (error) {
    console.error('Could not list media', error);
    return NextResponse.json({ error: 'Could not load the library' }, { status: 500 });
  }
  return NextResponse.json({ assets: data ?? [] });
}
