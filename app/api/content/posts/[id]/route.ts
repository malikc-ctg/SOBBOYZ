import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { ContentError, NOT_FOUND, failure, isId } from '@/lib/content/access';
import { filesById } from '@/lib/content/library';
import { PostInput } from '@/lib/content/post-input';
import { isEditable } from '@/lib/content/post-rules';
import { deleteDraft, findPost, saveDraft } from '@/lib/content/posts';
import { toCards } from '@/lib/content/views';

export const dynamic = 'force-dynamic';

const Body = z.object({ version: z.number().int(), content: PostInput });

/** One post with its files, and who wrote and approved it. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const service = await createServiceClient();
    const [card] = await toCards(service, [await findPost(service, params.id)]);
    const files = await filesById(service, [...card.media_ids, ...card.source_ids, card.cover_asset_id]);

    const { data: who, error } = await service
      .from('content_posts')
      .select('created_by, submitted_by, approved_by')
      .eq('id', params.id)
      .single();
    if (error) throw error;
    const { data: people, error: unnamed } = await service
      .from('profiles')
      .select('id, full_name')
      .in('id', Object.values(who).filter(Boolean));
    if (unnamed) throw unnamed;
    const nameOf = (id: string | null) => people?.find((person) => person.id === id)?.full_name ?? null;

    return NextResponse.json({
      post: card,
      files: Array.from(files.values()),
      people: {
        created: nameOf(who.created_by),
        submitted: nameOf(who.submitted_by),
        approved: nameOf(who.approved_by),
      },
    });
  } catch (error) {
    return failure(error, 'Could not load the post');
  }
}

/** Saves an edit, unless someone else saved first. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid post' }, { status: 400 });
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const service = await createServiceClient();
    const post = await findPost(service, params.id);
    if (!isEditable(post)) throw new ContentError('Take the post back before changing it', 409);
    const saved = await saveDraft(service, post, parsed.data.version, parsed.data.content);
    return NextResponse.json({ post: saved });
  } catch (error) {
    return failure(error, 'Could not save the post');
  }
}

/** Deletes a post that never left the app. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const service = await createServiceClient();
    const post = await findPost(service, params.id);
    await deleteDraft(service, params.id);
    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: 'content.post_deleted',
      entityType: 'content_post',
      entityId: params.id,
      oldValues: { title: post.title, caption: post.caption, status: post.status },
    });
    return NextResponse.json({ status: 'deleted' });
  } catch (error) {
    return failure(error, 'Could not delete the post');
  }
}
