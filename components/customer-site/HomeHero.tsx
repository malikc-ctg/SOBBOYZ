'use client';

import { useState } from 'react';
import { company, home, trustRow } from '@/content/site';
import { QuotePath } from '@/content/quote-paths';
import { QuoteWizard } from '@/components/customer-site/QuoteWizard';

const TICK_SVG = (
  <svg viewBox="0 0 16 16" fill="none">
    <path d="M2 8.5L6 12.5L14 3.5" stroke="#F4EFE3" strokeWidth="2.4" strokeLinecap="square" />
  </svg>
);

export function HomeHero({ initialPath }: { initialPath?: QuotePath | null }) {
  const [path, setPath] = useState<QuotePath | null>(initialPath ?? null);
  const isB2B = path === 'construction' || path === 'pm' || path === 'business';
  const badges = isB2B ? trustRow.b2b() : trustRow.home();

  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div>
          <span className="kicker rev" style={{ color: 'var(--mist)' }}>
            {home.hero.kicker}
          </span>
          <h1 className="rev d1">
            {home.hero.h1Line1}
            <br />
            <em>{home.hero.h1Line2}</em>
          </h1>
          <p className="lede rev d2">{home.hero.lede}</p>
          <div className="hero-ctas rev d3">
            <a className="btn btn-cream" href="#quote">
              {home.hero.primaryCta}
            </a>
            <a className="btn btn-ghost" href={company.phoneSms}>
              {home.hero.secondaryCta}
            </a>
          </div>
        </div>
        <div className="rev d4" id="quote">
          <QuoteWizard initialPath={initialPath} onPathChange={setPath} />
        </div>
      </div>

      <div className="trust">
        <div className="wrap">
          {badges.map((b) => (
            <div className="t" key={b.title}>
              <span className="tick">{TICK_SVG}</span>
              <div>
                <b>{b.title}</b>
                <small>{b.sub}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
