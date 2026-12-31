import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';

/** Roles allowed to use Sales OS and the CRM. Finance and operations stay admin-only. */
export const SALES_ROLES = ['admin', 'sales'];

/**
 * True when the request carries the scheduler secret (Vercel Cron sends it as a
 * bearer token). Fails closed: with no CRON_SECRET configured nothing passes.
 */
export function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('CRON_SECRET is not configured; refusing scheduled request');
    return false;
  }
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Verifies the request is from an authenticated user.
 * Returns the user object or a 401 NextResponse.
 *
 * Usage:
 *   const auth = await requireAuth();
 *   if (auth instanceof NextResponse) return auth;
 *   const user = auth; // authenticated user
 */
export async function requireAuth(): Promise<
  { id: string; email?: string; role?: string; full_name?: string; title?: string; [key: string]: any } | NextResponse
> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Attach role and profile info if available
    const { createServiceClient } = await import('@/lib/supabase/server');
    const serviceClient = await createServiceClient();
    const { data: profile } = await serviceClient
      .from('profiles')
      .select('role, full_name, title')
      .eq('id', user.id)
      .maybeSingle();

    // Never read a role from user_metadata: users can edit their own.
    return {
      ...user,
      role: profile?.role || user.app_metadata?.role || 'authenticated',
      full_name: profile?.full_name || user.user_metadata?.full_name || null,
      title: profile?.title || null,
    };
  } catch {
    return NextResponse.json(
      { error: 'Unauthorized: Authentication required' },
      { status: 401 }
    );
  }
}

/**
 * Verifies the request is from an authenticated user with a specific role.
 * Checks the `profiles` table for the role.
 */
export async function requireRole(allowedRoles: string[]): Promise<
  { id: string; email?: string; role: string; [key: string]: any } | NextResponse
> {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  // If already identified as an allowed role
  if (auth.role && allowedRoles.includes(auth.role)) {
    return auth as any;
  }

  try {
    const { createServiceClient } = await import('@/lib/supabase/server');
    const supabase = await createServiceClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name, title')
      .eq('id', auth.id)
      .single();

    if (!profile || !allowedRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: 'Forbidden: insufficient permissions' },
        { status: 403 }
      );
    }

    return { ...auth, role: profile.role, full_name: profile.full_name, title: profile.title };
  } catch {
    return NextResponse.json(
      { error: 'Forbidden: insufficient permissions' },
      { status: 403 }
    );
  }
}
