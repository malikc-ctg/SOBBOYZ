import { show } from '@/content/flags';
import { company, pmClients, propertyManagement } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';
import { FaqJsonLd, ServiceJsonLd } from '@/components/customer-site/JsonLd';
import { LeadForm } from '@/components/customer-site/LeadForm';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';
import { CityLinks } from '@/components/customer-site/CityLinks';

export const metadata = buildMetadata('/property-management');

export default function PropertyManagementPage() {
  const serviceCards = propertyManagement.services.cards();
  const visibleClients = pmClients.filter((c) => show(c.confirmed));

  return (
    <>
      <ServiceJsonLd
        name="Property management cleaning"
        description={propertyManagement.hero.lede}
        path="/property-management"
      />
      <FaqJsonLd items={propertyManagement.faq} />

      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {propertyManagement.hero.kicker}
          </span>
          <h1>{propertyManagement.hero.h1}</h1>
          <p>{propertyManagement.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <a className="btn btn-cream" href="#cform">
              {propertyManagement.hero.primaryCta}
            </a>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {propertyManagement.hero.secondaryCta}
            </a>
          </div>
          <div className="proof">
            {propertyManagement.hero.badges.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== SERVICES ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{propertyManagement.services.kicker}</span>
              <h2>{propertyManagement.services.heading}</h2>
            </div>
          </ScrollReveal>
          <div className="svc-grid">
            {serviceCards.map((card, idx) => (
              <ScrollReveal key={card.title}>
                <div className={`svc${idx === propertyManagement.services.featureIndex ? ' feature' : ''}`}>
                  <span className="idx">{String(idx + 1).padStart(2, '0')}</span>
                  <h3>{card.title}</h3>
                  <span className="cat">{card.label}</span>
                  <p>{card.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========== PROCESS ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{propertyManagement.process.kicker}</span>
              <h2>{propertyManagement.process.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="steps">
              {propertyManagement.process.steps.map((s) => (
                <div className="s" key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== COVERAGE CALLOUT ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="vert">
              <span className="kicker">{propertyManagement.coverage.kicker}</span>
              <h3 style={{ marginTop: 10 }}>{propertyManagement.coverage.heading}</h3>
              <p style={{ maxWidth: '52em' }}>{propertyManagement.coverage.body}</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== CLIENTS ([CONFIRM] GATED) ========== */}
      {visibleClients.length > 0 && (
        <section className="cs-block" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <ScrollReveal>
              <div className="sec-head">
                <span className="kicker">{propertyManagement.clients.kicker}</span>
                <h2>{propertyManagement.clients.heading}</h2>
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

      {/* ========== FAQ ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">Questions</span>
              <h2>Property management FAQ</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="faq">
              {propertyManagement.faq.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <CityLinks service="property-management" />

      {/* ========== FORM ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{propertyManagement.form.kicker}</span>
              <h2>{propertyManagement.form.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <LeadForm mode="pm" id="cform" />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
