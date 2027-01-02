import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { failure } from '@/lib/content/access';
import { PostInput } from '@/lib/content/post-input';
import { createDraft } from '@/lib/content/posts';
import { fromToronto } from '@/lib/content/time';
import { postsBetween, syncState, waitingPosts } from '@/lib/content/views';

export const dynamic = 'force-dynamic';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The posts of a range of Toronto days (the last one not included), and those waiting for someone. */
export async function GET(request: Request) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;

  const params = new URL(request.url).searchParams;
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  if (![from, to].every((day) => DAY.test(day) && !Number.isNaN(Date.parse(day)))) {
    return NextResponse.json({ error: 'Invalid dates' }, { status: 400 });
  }
  try {
    const service = await createServiceClient();
    const [posts, waiting, sync] = await Promise.all([
      postsBetween(service, fromToronto(from, '00:00'), fromToronto(to, '00:00')),
      waitingPosts(service),
      syncState(service),
    ]);
    return NextResponse.json({ posts, waiting, sync });
  } catch (error) {
    return failure(error, 'Could not load the posts');
  }
}

/** Starts a draft. */
export async function POST(request: Request) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const parsed = PostInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid post' }, { status: 400 });

  try {
    const post = await createDraft(await createServiceClient(), auth.id, parsed.data);
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    return failure(error, 'Could not save the post');
  }
}
