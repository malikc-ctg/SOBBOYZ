import { NextResponse } from 'next/server';
import { isCronRequest } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { ZERNIO_MISSING, failure } from '@/lib/content/access';
import { runSync } from '@/lib/content/sync';
import { isZernioConfigured } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Every morning: fresh numbers, and a last check for anything the live updates missed. */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isZernioConfigured()) return ZERNIO_MISSING();

  try {
    return NextResponse.json({ ran: await runSync(await createServiceClient(), 0) });
  } catch (error) {
    return failure(error, 'The content sync failed');
  }
}
