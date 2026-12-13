'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nav, quoteTargetFor } from '@/content/site';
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const hasProjects = visibleProjects().length > 0;
  const links = nav.links.filter((l) => !l.requiresProjects || hasProjects);
  const ctaHref = quoteTargetFor(cleanPath);

  return (
    <header className={`cs-header${hideHeader ? ' hide' : ''}`}>
      <div className="wrap hd">
        <Link className="logo" href="/" onClick={() => setMenuOpen(false)}>
          <img src="/nav-logo.png?v=2" alt={nav.logoAlt} />
        </Link>

        <nav className={`cs-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
          {links.map((l) => {
            const isActive = cleanPath === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={isActive ? 'active' : ''}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hd-cta">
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
            type="button"
            className={`burger${menuOpen ? ' open' : ''}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={nav.menuLabel}
            aria-expanded={menuOpen}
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
