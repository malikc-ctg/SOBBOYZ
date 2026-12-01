'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { company, mobileBar, quoteTargetFor } from '@/content/site';

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/customer-site') return '/';
  if (pathname.startsWith('/customer-site/')) {
    return pathname.replace('/customer-site', '') || '/';
  }
  return pathname;
}

export function MobileBar() {
  const pathname = usePathname() || '/';
  const cleanPath = normalizePath(pathname);
  const ctaHref = quoteTargetFor(cleanPath);

  return (
    <div className="mbar">
      <a href={company.phoneTel}>{mobileBar.call}</a>
      <a href={company.phoneSms}>{mobileBar.text}</a>
      {ctaHref.startsWith('#') ? (
        <a href={ctaHref}>{mobileBar.quote}</a>
      ) : (
        <Link href={ctaHref}>{mobileBar.quote}</Link>
      )}
    </div>
  );
}
