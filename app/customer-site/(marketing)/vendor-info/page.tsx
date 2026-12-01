import { company, vendorInfo } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';
import { LeadForm } from '@/components/customer-site/LeadForm';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';

export const metadata = buildMetadata('/vendor-info');

export default function VendorInfoPage() {
  return (
    <>
      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {vendorInfo.hero.kicker}
          </span>
          <h1>{vendorInfo.hero.h1}</h1>
          <p>{vendorInfo.hero.lede}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <a className="btn btn-cream" href="#request">
              {vendorInfo.hero.primaryCta}
            </a>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {vendorInfo.hero.secondaryCta}
            </a>
          </div>
          <div className="proof">
            {vendorInfo.hero.badges.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== VENDOR DOCUMENTS OVERVIEW ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{vendorInfo.sections.kicker}</span>
              <h2>{vendorInfo.sections.heading}</h2>
            </div>
          </ScrollReveal>
          <div className="vert-grid">
            {vendorInfo.sections.cards.map((card) => (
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

      {/* ========== REQUEST FORM ========== */}
      <section className="cs-block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{vendorInfo.form.kicker}</span>
              <h2>{vendorInfo.form.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <LeadForm mode="vendor_docs" id="request" />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
