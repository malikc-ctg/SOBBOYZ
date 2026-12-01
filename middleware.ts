import { updateSession } from '@/lib/supabase/middleware';
import { type NextRequest, NextResponse } from 'next/server';

const LEGACY_CLEAN_REDIRECTS: Record<string, string> = {
  '/customer-site': '/',
  '/customer-site/commercial': '/commercial',
  '/customer-site/residential': '/residential',
  '/customer-site/quote': '/quote',
};

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get('host') || '';
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  // 301 legacy /customer-site marketing paths to clean URLs on public site
  const cleanTarget = LEGACY_CLEAN_REDIRECTS[pathname];
  if (cleanTarget && (hostname.includes('seaofblue.ca') || hostname.includes('customer.localhost'))) {
    const dest = request.nextUrl.clone();
    dest.pathname = cleanTarget;
    return NextResponse.redirect(dest, 301);
  }

  // Rewrite seaofblue.ca requests (and customer.localhost) to the /customer-site folder
  if (hostname.includes('seaofblue.ca') || hostname.includes('customer.localhost')) {
    // 301 old /booking flow (exact root only; keep /booking/[jobId] intact)
    if (pathname === '/booking') {
      const dest = request.nextUrl.clone();
      dest.pathname = '/';
      dest.hash = 'quote';
      return NextResponse.redirect(dest, 301);
    }

    // Do not prefix API routes or global shared pages
    const isApi = url.pathname.startsWith('/api');
    const isGlobalPage =
      /^\/(monitoring|contact|terms|privacy|employees|employee|sobadmin|partner|booking|tracking|reset-password|apply|sitemap\.xml|robots\.txt)(\/|$)/.test(
        url.pathname
      );

    if (!isApi && !isGlobalPage) {
      if (!url.pathname.startsWith('/customer-site')) {
        url.pathname = `/customer-site${url.pathname === '/' ? '' : url.pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // Otherwise, default to standard app routing (seaofblue.app) and update session
  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!monitoring|_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
