import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/api-auth';
import { ZERNIO_MISSING, failure } from '@/lib/content/access';
import { isPlatform } from '@/lib/content/post-rules';
import { isUsable, isZernioConfigured, listAccounts } from '@/lib/content/zernio';

export const dynamic = 'force-dynamic';

/** The social accounts a post can go to. */
export async function GET() {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  if (!isZernioConfigured()) return ZERNIO_MISSING();

  try {
    const accounts = (await listAccounts()).filter((account) => isPlatform(account.platform));
    return NextResponse.json({
      accounts: accounts.map((account) => ({
        id: account.id,
        platform: account.platform,
        name: account.username || account.displayName || account.platform,
        usable: isUsable(account),
      })),
    });
  } catch (error) {
    return failure(error, 'Could not load the accounts');
  }
}
