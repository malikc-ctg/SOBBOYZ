import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { ContentError, NOT_FOUND, failure, isId } from '@/lib/content/access';
import { STAGES, cleanTags } from '@/lib/content/files';
import { filesById } from '@/lib/content/library';
import type { ContentPost } from '@/lib/content/post-rules';
import { POST_COLUMNS } from '@/lib/content/posts';
import { removeDeletedFiles } from '@/lib/content/sync';

export const dynamic = 'force-dynamic';

type Service = Awaited<ReturnType<typeof createServiceClient>>;

const Body = z.object({
  stage: z.enum(STAGES).optional(),
  tags: z.array(z.string()).max(50).optional(),
  jobId: z.string().uuid().nullable().optional(),
});

async function postsUsing(service: Service, id: string): Promise<ContentPost[]> {
  const { data, error } = await service
    .from('content_posts')
    .select(POST_COLUMNS)
    .or(`media_ids.cs.{${id}},source_ids.cs.{${id}},cover_asset_id.eq.${id}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as ContentPost[];
}

/** One file, with the posts that use it. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const service = await createServiceClient();
    const file = (await filesById(service, [params.id])).get(params.id);
    if (!file) return NOT_FOUND();
    return NextResponse.json({ file, posts: await postsUsing(service, params.id) });
  } catch (error) {
    return failure(error, 'Could not load the file');
  }
}

/** Changes the stage, tags or job. Sales staff can only change what they uploaded. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid change' }, { status: 400 });
  if (!isId(params.id)) return NOT_FOUND();
  const { stage, tags, jobId } = parsed.data;

  try {
    const service = await createServiceClient();
    const file = (await filesById(service, [params.id])).get(params.id);
    if (!file) return NOT_FOUND();
    if (auth.role !== 'admin' && file.uploaded_by !== auth.id) {
      throw new ContentError('You can only change files you uploaded', 403);
    }
    // The job decides whose permission counts, so it is fixed while a post is on its way out.
    if (jobId !== undefined && jobId !== file.job_id) {
      const busy = (await postsUsing(service, params.id)).some((post) =>
        ['sending', 'scheduled', 'publishing'].includes(post.status)
      );
      if (busy) throw new ContentError('Take back the scheduled post that uses this file first', 409);
    }

    const { error } = await service
      .from('media_assets')
      .update({
        ...(stage ? { stage } : {}),
        ...(tags ? { tags: cleanTags(tags) } : {}),
        ...(jobId === undefined ? {} : { job_id: jobId }),
      })
      .eq('id', params.id)
      .eq('status', 'ready');
    if (error?.code === '23503') throw new ContentError('That job no longer exists');
    if (error) throw error;
    if (jobId !== undefined && jobId !== file.job_id) {
      await logAudit({
        actorId: auth.id,
        actorEmail: auth.email,
        actorRole: auth.role,
        action: 'content.file_job_changed',
        entityType: 'media_asset',
        entityId: params.id,
        oldValues: { job_id: file.job_id },
        newValues: { job_id: jobId },
      });
    }
    return NextResponse.json({ file: (await filesById(service, [params.id])).get(params.id) });
  } catch (error) {
    return failure(error, 'Could not save the change');
  }
}

/** Deletes the original for good. Its record stays, so past results keep their source. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const service = await createServiceClient();
    const { data, error } = await service
      .from('media_assets')
      .update({ status: 'deleted', deleted_at: new Date().toISOString(), deleted_by: auth.id })
      .eq('id', params.id)
      .eq('status', 'ready')
      .select('original_filename, size_bytes')
      .maybeSingle();
    if (error) throw error;
    if (!data) return NOT_FOUND();
    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: 'content.file_deleted',
      entityType: 'media_asset',
      entityId: params.id,
      oldValues: data,
    });
    await removeDeletedFiles(service).catch((problem) => console.error('Will remove the file later', problem));
    return NextResponse.json({ status: 'deleted' });
  } catch (error) {
    return failure(error, 'Could not delete the file');
  }
}
