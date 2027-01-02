import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { ZERNIO_MISSING, failure } from '@/lib/content/access';
import { runSync } from '@/lib/content/sync';
import { syncState } from '@/lib/content/views';
import { isZernioConfigured } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Catches up with Zernio. Pages call it when they open; ?now=1 is the refresh button. */
export async function POST(request: Request) {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;
  if (!isZernioConfigured()) return ZERNIO_MISSING();

  try {
    const service = await createServiceClient();
    const ran = await runSync(service, new URL(request.url).searchParams.has('now') ? 1 : 10);
    return NextResponse.json({ ran, sync: await syncState(service) });
  } catch (error) {
    return failure(error, 'Could not refresh from Zernio');
  }
}
