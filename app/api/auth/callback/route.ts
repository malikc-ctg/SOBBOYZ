import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  // Only same-site paths: `next=@evil.com` would otherwise leave this domain
  const requested = searchParams.get('next') ?? '/';
  const next = requested.startsWith('/') ? requested : '/';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // If next is a full URL or starts with /, we can redirect.
      // E.g. next=/reset-password?portal=customer
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=Invalid_or_expired_auth_link`);
}
