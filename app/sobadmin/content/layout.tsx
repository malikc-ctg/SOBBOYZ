import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { MeProvider } from '@/components/content/Me';
import { SALES_ROLES, requireRole } from '@/lib/api-auth';

export default async function ContentLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireRole(SALES_ROLES);
  if (auth instanceof NextResponse) redirect('/sobadmin/login');
  const firstName = String(auth.full_name ?? '').split(' ')[0];
  return <MeProvider me={{ id: auth.id, firstName, isAdmin: auth.role === 'admin' }}>{children}</MeProvider>;
}
