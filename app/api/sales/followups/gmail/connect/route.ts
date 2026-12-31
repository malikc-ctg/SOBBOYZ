import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGmailOAuthUrl, getAllRepsGmailStatus, GMAIL_OAUTH_COOKIE } from '@/lib/sales/followups/gmailAgent';
import { getFollowupSystemSecrets } from '@/lib/sales/followups/claudeClient';
import { requireRole, SALES_ROLES } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(SALES_ROLES);
    if (auth instanceof NextResponse) return auth;

    const { searchParams, origin } = new URL(request.url);
    const statusOnly = searchParams.get('status');

    if (statusOnly) {
      const [reps, secrets] = await Promise.all([
        getAllRepsGmailStatus(),
        getFollowupSystemSecrets(),
      ]);
      return NextResponse.json({
        success: true,
        oauthConfigured: Boolean(secrets.GOOGLE_CLIENT_ID && secrets.GOOGLE_CLIENT_SECRET),
        reps,
      });
    }

    const supabaseUserClient = await createClient();
    const {
      data: { user },
    } = await supabaseUserClient.auth.getUser();

    const repParam = searchParams.get('rep') || user?.id || 'malik';
    const redirectUri = `${origin}/api/sales/followups/gmail/callback`;
    const nonce = crypto.randomUUID();
    const authUrl = await getGmailOAuthUrl(repParam, redirectUri, nonce);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(GMAIL_OAUTH_COOKIE, nonce, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600,
    });
    return response;
  } catch (err: any) {
    console.error('[API /api/sales/followups/gmail/connect] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
