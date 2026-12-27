'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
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
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [hideHeader, setHideHeader] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const closeAll = () => {
    setMenuOpen(false);
    setOpenGroup(null);
  };

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setHideHeader(true);
        closeAll();
      } else if (currentScrollY < lastScrollY) {
        setHideHeader(false);
      }
      lastScrollY = currentScrollY;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Return focus to the dropdown button if focus was inside its panel
      const group = document.activeElement?.closest('.cs-nav-group');
      group?.querySelector('button')?.focus();
      closeAll();
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Desktop dropdown closes on an outside click. The mobile menu keeps it open,
  // since collapsing it mid-tap would shift the links below.
  useEffect(() => {
    if (!openGroup || menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const group = navRef.current?.querySelector('.cs-nav-group.open');
      if (!group?.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [openGroup, menuOpen]);

  const hasProjects = visibleProjects().length > 0;
  const items = nav.items.filter((i) => 'links' in i || !i.requiresProjects || hasProjects);
  const ctaHref = quoteTargetFor(cleanPath);

  // Sub-pages keep their section highlighted, e.g. /blog/some-post under Blog
  const isActivePath = (href: string) =>
    cleanPath === href || (href !== '/' && cleanPath.startsWith(`${href}/`));

  const renderLink = (l: { href: string; label: string; note?: string }) => {
    const isActive = isActivePath(l.href);
    return (
      <Link
        key={l.href}
        href={l.href}
        className={isActive ? 'active' : ''}
        aria-current={cleanPath === l.href ? 'page' : undefined}
        onClick={closeAll}
      >
        {l.label}
        {l.note && <small>{l.note}</small>}
      </Link>
    );
  };

  return (
    <header className={`cs-header${hideHeader ? ' hide' : ''}`}>
      <div className="wrap hd">
        <Link className="logo" href="/" onClick={closeAll}>
          <img src="/nav-logo.png?v=2" alt={nav.logoAlt} />
        </Link>

        <nav ref={navRef} className={`cs-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
          {items.map((item) => {
            if (!('links' in item)) return renderLink(item);

            const isOpen = openGroup === item.label;
            const isActive = item.links.some((l) => isActivePath(l.href));
            const panelId = `cs-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`;
            return (
              <div
                key={item.label}
                className={`cs-nav-group${isOpen ? ' open' : ''}`}
                onBlur={(e) => {
                  const next = e.relatedTarget;
                  if (!menuOpen && next && !e.currentTarget.contains(next)) setOpenGroup(null);
                }}
              >
                <button
                  type="button"
                  className={isActive ? 'active' : ''}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenGroup(isOpen ? null : item.label)}
                >
                  {item.label}
                  <svg viewBox="0 0 10 6" aria-hidden="true">
                    <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <div id={panelId} className="cs-nav-panel">
                  {item.links.map(renderLink)}
                </div>
              </div>
            );
          })}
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
            type="button"
            className={`burger${menuOpen ? ' open' : ''}`}
            onClick={() => {
              // The mobile menu opens with its first dropdown already expanded
              const firstGroup = items.find((i) => 'links' in i);
              setMenuOpen(!menuOpen);
              setOpenGroup(menuOpen ? null : firstGroup?.label ?? null);
            }}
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
