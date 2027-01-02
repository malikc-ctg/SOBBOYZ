import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { failure } from '@/lib/content/access';
import { refreshPost, stopRefused } from '@/lib/content/posts';
import { alertFailures } from '@/lib/content/sync';
import { verifyZernioWebhook } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Zernio reports that a post changed. The message only says which post: its
 * state is read from Zernio, so late or repeated messages do no harm. An error
 * answer makes Zernio try again later.
 */
export async function POST(request: Request) {
  const body = await request.text();
  if (!verifyZernioWebhook(request.headers, body)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  try {
    const event = JSON.parse(body);
    const service = await createServiceClient();
    await service.from('content_sync').update({ last_event_at: new Date().toISOString() }).eq('id', true);

    const id = event.data?.object?.id;
    if (!event.test && String(event.type).startsWith('post.') && typeof id === 'string') {
      await refreshPost(service, id);
      await stopRefused(service).catch((problem) => console.error('The next sync stops a post', problem));
      await alertFailures(service);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    return failure(error, 'Could not process the update');
  }
}
