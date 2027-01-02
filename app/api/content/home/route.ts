import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { createServiceClient } from '@/lib/supabase/server';
import { failure } from '@/lib/content/access';
import { homeData } from '@/lib/content/views';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRole(['admin', 'sales']);
  if (auth instanceof NextResponse) return auth;
  try {
    return NextResponse.json(await homeData(await createServiceClient()));
  } catch (error) {
    return failure(error, 'Could not load the content overview');
  }
}
