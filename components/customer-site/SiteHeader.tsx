'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { company, nav, quoteTargetFor } from '@/content/site';
import { visibleProjects } from '@/content/projects';

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/customer-site') return '/';
  if (pathname.startsWith('/customer-site/')) {
    return pathname.replace('/customer-site', '') || '/';
  }
  return pathname;
}

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const cleanPath = normalizePath(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hideHeader, setHideHeader] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setHideHeader(true);
        setMenuOpen(false);
      } else if (currentScrollY < lastScrollY) {
        setHideHeader(false);
      }
      lastScrollY = currentScrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const hasProjects = visibleProjects().length > 0;
  const links = nav.links.filter((l) => !l.requiresProjects || hasProjects);
  const ctaHref = quoteTargetFor(cleanPath);

  return (
    <header className={`cs-header${hideHeader ? ' hide' : ''}`}>
      <div className="wrap hd">
        <Link className="logo" href="/">
          <img
            src="/nav-logo.png?v=2"
            alt={nav.logoAlt}
            style={{ height: '22px', width: 'auto', display: 'block' }}
          />
        </Link>

        <nav className={`cs-nav${menuOpen ? ' open' : ''}`}>
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cleanPath === l.href ? 'active' : ''}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hd-cta">
          <a className="hd-phone" href={company.phoneTel}>
            {company.phoneDisplay}
          </a>
          {ctaHref.startsWith('#') ? (
            <a className="btn btn-solid" href={ctaHref}>
              {nav.cta}
            </a>
          ) : (
            <Link className="btn btn-solid" href={ctaHref}>
              {nav.cta}
            </Link>
          )}
          <button
            className="burger"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={nav.menuLabel}
          >
            <i />
            <i />
            <i />
          </button>
        </div>
      </div>
    </header>
  );
}
