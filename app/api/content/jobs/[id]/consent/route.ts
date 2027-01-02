import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { NOT_FOUND, failure, isId } from '@/lib/content/access';
import { setConsent } from '@/lib/content/consent';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const Body = z.object({ allowed: z.boolean(), note: z.string().trim().max(500).nullish() });

/** Records whether the client allows marketing use. Withdrawing it takes back scheduled posts. */
export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid answer' }, { status: 400 });
  if (!isId(params.id)) return NOT_FOUND();

  try {
    const { allowed, note } = parsed.data;
    const result = await setConsent(await createServiceClient(), auth.id, params.id, allowed, note || null);
    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: 'content.permission_set',
      entityType: 'job',
      entityId: params.id,
      newValues: { allowed, note, ...result },
    });
    return NextResponse.json(result);
  } catch (error) {
    return failure(error, 'Could not save the client’s answer');
  }
}
