import Link from 'next/link';
import { about, company, home, quoteTargetFor, serviceAreas } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';

export const metadata = buildMetadata('/about');

export default function AboutPage() {
  return (
    <>
      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {about.hero.kicker}
          </span>
          <h1>{about.hero.h1}</h1>
          <p>{about.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <Link className="btn btn-cream" href={quoteTargetFor('/about')}>
              {about.hero.primaryCta}
            </Link>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {about.hero.secondaryCta}
            </a>
          </div>
          <div className="proof">
            {about.hero.badges.map((b) => (
              <span key={b} className="chip">
                {b}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== WHO WE WORK WITH ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{about.who.kicker}</span>
              <h2>{about.who.heading}</h2>
              <p>{about.who.intro}</p>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {about.who.cards.map((card) => (
              <ScrollReveal key={card.href}>
                <div className="svc" style={{ height: '100%' }}>
                  <h3>{card.title}</h3>
                  <span className="cat">{card.label}</span>
                  <p>{card.body}</p>
                  <Link href={card.href} className="svc-link">
                    {card.link}
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== HOW WE WORK ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{about.how.kicker}</span>
              <h2>{about.how.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="why-grid">
              {about.how.blocks.map((b) => (
                <div className="w" key={b.title}>
                  <h3>{b.title}</h3>
                  <p>{b.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== SERVICE AREAS ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head" style={{ marginBottom: 22 }}>
              <span className="kicker">{home.areas.kicker}</span>
              <h2>{home.areas.heading}</h2>
              <p>{home.areas.body}</p>
            </div>
            <div className="areas">
              {Array.from(new Set([...serviceAreas.residential, ...serviceAreas.commercial])).map((a) => (
                <span key={a} className="chip">
                  {a}
                </span>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
