import { NextRequest, NextResponse } from 'next/server';
import { processAbandonedBookings } from '@/lib/marketing-automation';
import { isCronRequest } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await processAbandonedBookings();
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
