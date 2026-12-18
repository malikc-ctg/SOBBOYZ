import { show } from '@/content/flags';
import { commercial, commercialClients, company } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';
import { ServiceJsonLd } from '@/components/customer-site/JsonLd';
import { LeadForm } from '@/components/customer-site/LeadForm';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';
import { CityLinks } from '@/components/customer-site/CityLinks';

export const metadata = buildMetadata('/commercial');

export default function CommercialPage() {
  const badges = commercial.hero.badges();
  const steps = commercial.process.steps();
  const visibleClients = commercialClients.filter((c) => show(c.confirmed));

  return (
    <>
      <ServiceJsonLd
        name={commercial.hero.kicker}
        description={commercial.hero.lede}
        path="/commercial"
      />
      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {commercial.hero.kicker}
          </span>
          <h1>{commercial.hero.h1}</h1>
          <p>{commercial.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <a className="btn btn-cream" href="#cform">
              {commercial.hero.primaryCta}
            </a>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {commercial.hero.secondaryCta}
            </a>
          </div>
          <div className="proof">
            {badges.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== WHO WE SERVE ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{commercial.verticals.kicker}</span>
              <h2>{commercial.verticals.heading}</h2>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {commercial.verticals.cards.map((card) => (
              <ScrollReveal key={card.title}>
                <div className="vert">
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FLOOR CARE ========== */}
      <section className="cs-block" id="floor-care" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{commercial.floorCare.kicker}</span>
              <h2>{commercial.floorCare.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="vert">
              <h3>{commercial.floorCare.title}</h3>
              <p>{commercial.floorCare.body}</p>
              <ul>
                {commercial.floorCare.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== PROCESS ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{commercial.process.kicker}</span>
              <h2>{commercial.process.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="steps">
              {steps.map((s) => (
                <div className="s" key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== CLIENTS ([CONFIRM] GATED) ========== */}
      {visibleClients.length > 0 && (
        <section className="cs-block">
          <div className="wrap">
            <ScrollReveal>
              <div className="sec-head">
                <span className="kicker">{commercial.clients.kicker}</span>
                <h2>{commercial.clients.heading}</h2>
              </div>
            </ScrollReveal>
            <div className="rvs">
              {visibleClients.map((cl) => (
                <ScrollReveal key={cl.name}>
                  <div className="rv">
                    <b>{cl.name}</b>
                    <small>{cl.location}</small>
                    <p style={{ fontStyle: 'normal', marginBottom: 0 }}>{cl.scope}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CityLinks service="commercial" />

      {/* ========== WALKTHROUGH FORM ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{commercial.form.kicker}</span>
              <h2>{commercial.form.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <LeadForm mode="business" id="cform" />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
