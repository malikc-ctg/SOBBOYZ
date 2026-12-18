import Link from 'next/link';
import { notFound } from 'next/navigation';
import { company } from '@/content/site';
import { getCityServicePage, nearbyFor, otherServicesIn, type ServiceKey } from '@/content/locations';
import { BreadcrumbJsonLd, CityServiceJsonLd, FaqJsonLd } from '@/components/customer-site/JsonLd';
import { LeadForm } from '@/components/customer-site/LeadForm';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';

const chipLink = { textDecoration: 'none' } as const;

export function CityServicePage({ service, citySlug }: { service: ServiceKey; citySlug: string }) {
  const page = getCityServicePage(service, citySlug);
  if (!page) notFound();
  const { config, city, content } = page;

  const path = `${config.path}/${city.slug}`;
  const h1 = config.h1(city.name);
  const faqItems = [...content.faq, ...config.sharedFaq(city.name)];
  const steps = config.process.steps();
  const cards = config.scope.cards();
  const nearby = nearbyFor(service, city);
  const otherServices = otherServicesIn(service, city);
  const primaryIsAnchor = config.primaryCta.href.startsWith('#');

  return (
    <>
      <CityServiceJsonLd
        name={h1}
        description={config.description(city.name)}
        path={path}
        city={city.name}
        region={city.region}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '' },
          { name: config.shortName, path: config.path },
          { name: city.name, path },
        ]}
      />
      <FaqJsonLd items={faqItems} />

      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            <Link href={config.path} style={{ color: 'inherit' }}>
              {config.shortName}
            </Link>
            {` · ${city.region}`}
          </span>
          <h1>{h1}</h1>
          <p>{content.intro}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            {primaryIsAnchor ? (
              <a className="btn btn-cream" href={config.primaryCta.href}>
                {config.primaryCta.label}
              </a>
            ) : (
              <Link className="btn btn-cream" href={config.primaryCta.href}>
                {config.primaryCta.label}
              </Link>
            )}
            <a className="btn btn-ghost" href={company.phoneTel}>
              {`Call ${company.phoneDisplay}`}
            </a>
          </div>
          <div className="proof">
            {config.badges().map((b) => (
              <span key={b} className="chip">
                {b}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== LOCAL ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{city.name}</span>
              <h2>{content.localHeading}</h2>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {content.local.map((item) => (
              <ScrollReveal key={item.label}>
                <div className="vert">
                  <h3>{item.label.replace(/:$/, '')}</h3>
                  <p>{item.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
          {city.neighbourhoods.length > 0 && (
            <ScrollReveal>
              <h3 style={{ marginTop: 40, fontSize: 20, color: 'var(--navy)' }}>{config.areasHeading(city.name)}</h3>
              <div className="areas" style={{ marginTop: 14 }}>
                {city.neighbourhoods.map((n) => (
                  <span key={n} className="chip">
                    {n}
                  </span>
                ))}
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>

      {/* ========== SCOPE ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{config.scope.kicker}</span>
              <h2>{config.scope.heading(city.name)}</h2>
              <p>{config.scope.note}</p>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {cards.map((card) => (
              <ScrollReveal key={card.title}>
                <div className="vert">
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                  {card.items && card.items.length > 0 && (
                    <ul>
                      {card.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </ScrollReveal>
            ))}
          </div>
          <ScrollReveal>
            <Link className="post-more" href={config.path} style={{ marginTop: 28 }}>
              {config.scope.linkLabel}
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== PROCESS ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{config.process.kicker}</span>
              <h2>{config.process.heading}</h2>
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

      {/* ========== FAQ ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">Questions</span>
              <h2>{`${config.shortName} in ${city.name}: common questions`}</h2>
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

      {/* ========== RELATED LINKS ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          {nearby.length > 0 && (
            <ScrollReveal>
              <h3 style={{ fontSize: 20, color: 'var(--navy)' }}>{`${config.shortName} in other cities`}</h3>
              <div className="areas" style={{ marginTop: 14 }}>
                {nearby.map((c) => (
                  <Link key={c.slug} className="chip" href={`${config.path}/${c.slug}`} style={chipLink}>
                    {c.name}
                  </Link>
                ))}
              </div>
            </ScrollReveal>
          )}
          {otherServices.length > 0 && (
            <ScrollReveal>
              <h3 style={{ marginTop: 32, fontSize: 20, color: 'var(--navy)' }}>{`More services in ${city.name}`}</h3>
              <div className="areas" style={{ marginTop: 14 }}>
                {otherServices.map((s) => (
                  <Link key={s.key} className="chip" href={`${s.path}/${city.slug}`} style={chipLink}>
                    {`${s.shortName} in ${city.name}`}
                  </Link>
                ))}
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>

      {/* ========== FORM OR QUOTE ========== */}
      {config.form ? (
        <section className="cs-block">
          <div className="wrap">
            <ScrollReveal>
              <div className="sec-head">
                <span className="kicker">Start here</span>
                <h2>{config.form.heading(city.name)}</h2>
              </div>
            </ScrollReveal>
            <ScrollReveal>
              <LeadForm mode={config.form.mode} id="cform" />
            </ScrollReveal>
          </div>
        </section>
      ) : (
        <section className="cs-block">
          <div className="wrap">
            <div className="post-cta" style={{ marginTop: 0, maxWidth: 720 }}>
              <h2>{`Get your ${city.name} house cleaning price`}</h2>
              <p>
                Pick a package and enter your home details to see your price in about a minute. You can also call us at{' '}
                <a href={company.phoneTel}>{company.phoneDisplay}</a>.
              </p>
              <div className="post-cta-links">
                <Link className="btn btn-navy" href={config.primaryCta.href}>
                  {config.primaryCta.label}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
