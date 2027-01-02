import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { ZERNIO_MISSING, failure } from '@/lib/content/access';
import { isStorageConfigured } from '@/lib/content/r2';
import { connectWebhook, hasWebhook, isZernioConfigured } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';

const webhookUrl = () =>
  `${(process.env.NEXT_PUBLIC_APP_URL || 'https://seaofblue.app').replace(/\/$/, '')}/api/webhooks/zernio`;

/** Which connections are in place. Never answers with a key, only whether it is there. */
export async function GET() {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;

  let webhook = false;
  let zernioProblem: string | null = null;
  if (isZernioConfigured()) {
    try {
      webhook = await hasWebhook(webhookUrl());
    } catch (error) {
      zernioProblem = (error as Error).message;
    }
  }
  return NextResponse.json({
    storage: isStorageConfigured(),
    zernio: isZernioConfigured(),
    zernioProblem,
    webhook,
    schedule: Boolean(process.env.CRON_SECRET),
    email: Boolean(process.env.RESEND_API_KEY),
  });
}

/** Asks Zernio to report every change to this app as it happens. */
export async function POST() {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  if (!isZernioConfigured()) return ZERNIO_MISSING();

  try {
    await connectWebhook(webhookUrl());
    return NextResponse.json({ webhook: true });
  } catch (error) {
    return failure(error, 'Could not connect the live updates');
  }
}
