'use client';

import { useState } from 'react';
import { company, home, trustRow } from '@/content/site';
import { constructionProof, heroByPath, QuotePath } from '@/content/quote-paths';
import { projectBySlug } from '@/content/projects';
import { QuoteWizard } from '@/components/customer-site/QuoteWizard';

const TICK_SVG = (
  <svg viewBox="0 0 16 16" fill="none">
    <path d="M2 8.5L6 12.5L14 3.5" stroke="#F4EFE3" strokeWidth="2.4" strokeLinecap="square" />
  </svg>
);

type HeroVariant = 'default' | QuotePath;
const HERO_VARIANTS: HeroVariant[] = ['default', 'home', 'construction', 'pm', 'business'];

/** Construction proof: only projects that pass the approval checks in content/projects.ts. */
const proofLine = constructionProof.line(
  constructionProof.items.filter((item) => projectBySlug(item.slug)).map((item) => item.text)
);

/** Before a path is picked, the hero keeps its original headline and paragraph. */
function heroText(v: HeroVariant): { h1: string; lede: string; proof: string } {
  if (v === 'default') return { h1: home.hero.h1, lede: home.hero.lede, proof: '' };
  return { ...heroByPath[v], proof: v === 'construction' ? proofLine : '' };
}

export function HomeHero({ initialPath }: { initialPath?: QuotePath | null }) {
  const [path, setPath] = useState<QuotePath | null>(initialPath ?? null);
  const isB2B = path === 'construction' || path === 'pm' || path === 'business';
  const badges = isB2B ? trustRow.b2b() : trustRow.home();
  const active: HeroVariant = path ?? 'default';

  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div>
          <span className="kicker rev" style={{ color: 'var(--mist)' }}>
            {home.hero.kicker}
          </span>
          {/* Every version sits in the same grid cell, so the block keeps the height of the
              longest one and the form does not move when the text changes. Only the active
              version is visible and only it is the h1. */}
          <div className="hero-swap hero-swap-h1 rev d1">
            {HERO_VARIANTS.map((v) =>
              v === active ? (
                <h1 key={v}>{heroText(v).h1}</h1>
              ) : (
                <p key={v} className="disp hero-h1" aria-hidden="true">
                  {heroText(v).h1}
                </p>
              )
            )}
          </div>
          <h2 className="hero-sub rev d1">{home.hero.tagline}</h2>
          <div className="hero-swap rev d2">
            {HERO_VARIANTS.map((v) => {
              const t = heroText(v);
              return (
                <p key={v} className="lede" aria-hidden={v === active ? undefined : true}>
                  {t.lede}
                  {t.proof && (
                    <>
                      <br />
                      {t.proof}
                    </>
                  )}
                </p>
              );
            })}
          </div>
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
