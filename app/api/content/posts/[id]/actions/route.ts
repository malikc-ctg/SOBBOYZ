import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { NOT_FOUND, STORAGE_MISSING, ZERNIO_MISSING, failure, isId } from '@/lib/content/access';
import {
  approvePost,
  duplicate,
  findPost,
  requestChanges,
  submitForReview,
  takeBack,
  tryAgain,
} from '@/lib/content/posts';
import { isStorageConfigured } from '@/lib/content/r2';
import { isZernioConfigured } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';
// Approving copies the finished video to Zernio, which takes a while for a large one.
export const maxDuration = 300;

const version = z.number().int();
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('submit'), version }),
  z.object({ action: z.literal('request_changes'), version, note: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal('approve'), version, confirmedTikTok: z.boolean().default(false) }),
  z.object({ action: z.literal('take_back') }),
  z.object({ action: z.literal('try_again') }),
  z.object({ action: z.literal('duplicate') }),
]);

/** Moves a post along: review, approval, sending, taking back. Answers with the post as it is now. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  if (!isId(params.id)) return NOT_FOUND();
  const body = parsed.data;
  if (['approve', 'take_back', 'try_again'].includes(body.action) && !isZernioConfigured()) return ZERNIO_MISSING();
  if (['approve', 'try_again'].includes(body.action) && !isStorageConfigured()) return STORAGE_MISSING();

  try {
    const service = await createServiceClient();
    let id = params.id;
    if (body.action === 'submit') await submitForReview(service, auth.id, id, body.version);
    else if (body.action === 'request_changes') await requestChanges(service, id, body.version, body.note);
    else if (body.action === 'approve') await approvePost(service, auth.id, id, body.version, body.confirmedTikTok);
    else if (body.action === 'take_back') await takeBack(service, await findPost(service, id));
    else if (body.action === 'try_again') await tryAgain(service, await findPost(service, id));
    else id = (await duplicate(service, auth.id, await findPost(service, id))).id;

    const post = await findPost(service, id);
    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: `content.post_${body.action}`,
      entityType: 'content_post',
      entityId: params.id,
      newValues: { version: post.version, status: post.status, problem: post.last_error },
    });
    return NextResponse.json({ post });
  } catch (error) {
    return failure(error, 'That did not work. Reload the page to see where the post stands.');
  }
}
