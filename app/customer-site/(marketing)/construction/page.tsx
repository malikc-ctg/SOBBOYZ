import Link from 'next/link';
import { show } from '@/content/flags';
import { company, construction } from '@/content/site';
import { projectBySlug, projectCat } from '@/content/projects';
import { buildMetadata } from '@/lib/seo-metadata';
import { FaqJsonLd, ServiceJsonLd } from '@/components/customer-site/JsonLd';
import { LeadForm } from '@/components/customer-site/LeadForm';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';
import { CityLinks } from '@/components/customer-site/CityLinks';

export const metadata = buildMetadata('/construction');

export default function ConstructionPage() {
  const faqItems = construction.faq();
  const recentProjects = construction.recentProjects.slugs
    .map(projectBySlug)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      <ServiceJsonLd
        name={construction.hero.kicker}
        description={construction.hero.lede}
        path="/construction"
      />
      <FaqJsonLd items={faqItems} />

      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {construction.hero.kicker}
          </span>
          <h1>{construction.hero.h1}</h1>
          <p>{construction.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <a className="btn btn-cream" href="#cform">
              {construction.hero.primaryCta}
            </a>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {construction.hero.secondaryCta}
            </a>
          </div>
          <div className="proof">
            {construction.hero.badges.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== FOUR PHASES ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{construction.phases.kicker}</span>
              <h2>{construction.phases.heading}</h2>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {construction.phases.cards.map((card) => (
              <ScrollReveal key={card.title}>
                <div className="vert">
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <ScrollReveal>
            <p className="inherit-note" style={{ marginTop: 22, marginBottom: 0 }}>
              {construction.phases.note} {construction.phases.detailing}
            </p>
          </ScrollReveal>

          {show(construction.finishing.confirmed) && (
            <ScrollReveal>
              <div className="vert" style={{ marginTop: 24 }}>
                <h3>{construction.finishing.title}</h3>
                <p>{construction.finishing.body}</p>
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>

      {/* ========== PROJECT TYPES ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head" style={{ marginBottom: 22 }}>
              <span className="kicker">{construction.projectTypes.kicker}</span>
              <h2>{construction.projectTypes.heading}</h2>
            </div>
            <div className="areas">
              {construction.projectTypes.items.map((item) => (
                <span key={item} className="chip">
                  {item}
                </span>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== PROCESS ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{construction.process.kicker}</span>
              <h2>{construction.process.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="steps">
              {construction.process.steps.map((s) => (
                <div className="s" key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== RECENT PROJECTS ([CONFIRM] GATED) ========== */}
      {recentProjects.length > 0 && (
        <section className="cs-block">
          <div className="wrap">
            <ScrollReveal>
              <div className="sec-head">
                <span className="kicker">{construction.recentProjects.kicker}</span>
                <h2>{construction.recentProjects.heading}</h2>
              </div>
            </ScrollReveal>
            <div className="vert-grid">
              {recentProjects.map((p) => (
                <ScrollReveal key={p.slug}>
                  <div className="vert">
                    <h3>{p.title}</h3>
                    <p style={{ marginBottom: 6 }}>
                      <strong>{projectCat(p)}</strong>
                    </p>
                    <p>{p.summary}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
            <div style={{ marginTop: 24 }}>
              <Link className="btn btn-navy" href="/projects">
                {construction.recentProjects.link}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ========== VENDOR DOCUMENTS ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="vert">
              <span className="kicker">{construction.vendor.kicker}</span>
              <h3 style={{ marginTop: 10 }}>{construction.vendor.heading}</h3>
              <p style={{ maxWidth: '52em', marginBottom: 20 }}>{construction.vendor.body}</p>
              <Link className="btn btn-navy" href={construction.vendor.href}>
                {construction.vendor.button}
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========== FAQ ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">Questions</span>
              <h2>Construction cleaning FAQ</h2>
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

      <CityLinks service="construction" />

      {/* ========== BID REQUEST FORM ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{construction.form.kicker}</span>
              <h2>{construction.form.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <LeadForm mode="construction" id="cform" />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
