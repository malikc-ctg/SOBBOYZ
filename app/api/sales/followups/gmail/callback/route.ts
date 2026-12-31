import { NextRequest, NextResponse } from 'next/server';
import { exchangeGmailCodeAndSave, isGmailStateValid, GMAIL_OAUTH_COOKIE } from '@/lib/sales/followups/gmailAgent';
import { requireRole, SALES_ROLES } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(SALES_ROLES);
    if (auth instanceof NextResponse) return auth;

    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state') || '';
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(`${origin}/sales?gmail_error=${encodeURIComponent(error)}`);
    }

    if (!code) {
      return NextResponse.redirect(`${origin}/sales?gmail_error=missing_code`);
    }

    if (!isGmailStateValid(state, request.cookies.get(GMAIL_OAUTH_COOKIE)?.value)) {
      return NextResponse.redirect(`${origin}/sales?gmail_error=invalid_state`);
    }

    const redirectUri = `${origin}/api/sales/followups/gmail/callback`;
    const stored = await exchangeGmailCodeAndSave(code, state, redirectUri);

    const response = NextResponse.redirect(
      `${origin}/sales?gmail_connected=${encodeURIComponent(stored.gmail_address)}&rep=${encodeURIComponent(stored.rep_key)}`
    );
    response.cookies.delete(GMAIL_OAUTH_COOKIE);
    return response;
  } catch (err: any) {
    console.error('[API /api/sales/followups/gmail/callback] Error:', err);
    const { origin } = new URL(request.url);
    return NextResponse.redirect(
      `${origin}/sales?gmail_error=${encodeURIComponent(err.message || 'oauth_failed')}`
    );
  }
}
