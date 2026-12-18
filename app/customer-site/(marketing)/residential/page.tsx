import Link from 'next/link';
import { ADD_ONS } from '@/lib/pricing/constants';
import { company, residential } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';
import { FaqJsonLd, ServiceJsonLd } from '@/components/customer-site/JsonLd';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';
import { CityLinks } from '@/components/customer-site/CityLinks';

export const metadata = buildMetadata('/residential');

function formatAddOnLine(label: string, addOnId: string | null): string {
  if (!addOnId) return label;
  const def = ADD_ONS.find((a) => a.id === addOnId);
  if (!def || def.price === null || def.price === undefined) return label;
  return `${label} (from $${def.price})`;
}

export default function ResidentialPage() {
  const faqItems = residential.faq();
  const quoteHref = '/?for=home#quote';

  return (
    <>
      <ServiceJsonLd
        name={residential.hero.kicker}
        description={residential.hero.lede}
        path="/residential"
      />
      <FaqJsonLd items={faqItems} />

      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {residential.hero.kicker}
          </span>
          <h1>{residential.hero.h1}</h1>
          <p>{residential.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <Link className="btn btn-cream" href={quoteHref}>
              {residential.hero.primaryCta}
            </Link>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {residential.hero.secondaryCta}
            </a>
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== PACKAGES ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <p className="inherit-note">{residential.inheritNote}</p>
          </ScrollReveal>

          {residential.packages.map((pkg) => (
            <ScrollReveal key={pkg.name}>
              <div className="pkg">
                <div>
                  <h3>{pkg.name}</h3>
                  <span className="tag">{pkg.tag}</span>
                </div>
                <ul>
                  {pkg.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="p-cta">
                  <small>{residential.priceNote}</small>
                  <Link className="btn btn-navy" href={quoteHref}>
                    {residential.cta}
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          ))}

          <ScrollReveal>
            <p style={{ marginTop: 26, color: '#4c5a68', fontSize: 15, maxWidth: '52em' }}>
              {residential.pricingNote}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== ADD-ONS ========== */}
      <section className="cs-block" id="add-ons" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{residential.addOns.kicker}</span>
              <h2>{residential.addOns.heading}</h2>
              <p>{residential.addOns.note}</p>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="pkg">
              <div>
                <h3>{residential.addOns.kicker}</h3>
                <span className="tag">{residential.addOns.tag}</span>
              </div>
              <ul>
                {residential.addOns.items.map((item) => (
                  <li key={item.label}>{formatAddOnLine(item.label, item.addOnId)}</li>
                ))}
              </ul>
              <div className="p-cta">
                <small>{residential.priceNote}</small>
                <Link className="btn btn-navy" href={quoteHref}>
                  {residential.cta}
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== GUARANTEE ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="vert">
              <span className="kicker">{residential.guarantee.kicker}</span>
              <h3 style={{ marginTop: 10 }}>{residential.guarantee.heading}</h3>
              <p style={{ maxWidth: '52em' }}>{residential.guarantee.body}</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <CityLinks service="residential" />

      {/* ========== FAQ ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{residential.faqHead.kicker}</span>
              <h2>{residential.faqHead.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="faq">
              {faqItems.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
