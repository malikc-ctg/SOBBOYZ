import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { failure } from '@/lib/content/access';
import { clipsIn, publishedSince, syncState } from '@/lib/content/views';

export const dynamic = 'force-dynamic';

const RANGES = [30, 90, 365];

/** Every post of the last 30, 90 or 365 days with its numbers, and the clips behind them. */
export async function GET(request: Request) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;

  const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
  if (!RANGES.includes(days)) return NextResponse.json({ error: 'Invalid period' }, { status: 400 });
  try {
    const service = await createServiceClient();
    const posts = await publishedSince(service, new Date(Date.now() - days * 24 * 60 * 60_000));
    const [clips, sync] = await Promise.all([clipsIn(service, posts), syncState(service)]);
    return NextResponse.json({
      posts: posts.map(({ id, origin, title, caption, published_at, preview_url, targets }) => ({
        id,
        origin,
        name: (title || caption).slice(0, 160),
        published_at,
        preview_url,
        targets: targets.map(({ platform, url, metrics }) => ({ platform, url, metrics })),
      })),
      clips,
      sync,
    });
  } catch (error) {
    return failure(error, 'Could not load the results');
  }
}
