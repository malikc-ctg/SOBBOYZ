import Link from 'next/link';
import { show } from '@/content/flags';
import { home, logoWall, reviews, serviceAreas } from '@/content/site';
import { projectBySlug, projectCat } from '@/content/projects';
import { QuotePath } from '@/content/quote-paths';
import { buildMetadata } from '@/lib/seo-metadata';
import { HomeHero } from '@/components/customer-site/HomeHero';
import { LocalBusinessJsonLd } from '@/components/customer-site/JsonLd';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { ServiceAreaChecker } from '@/components/customer-site/ServiceAreaChecker';
import { WaveCut } from '@/components/customer-site/WaveCut';

export const metadata = buildMetadata('/');

function parseFor(val: string | string[] | undefined): QuotePath | null {
  const s = Array.isArray(val) ? val[0] : val;
  if (s === 'home' || s === 'construction' || s === 'pm' || s === 'business') return s;
  return null;
}

export default function CustomerHomePage({
  searchParams,
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  const initialPath = parseFor(searchParams?.for);
  const recentProjects = home.recentProjects.slugs
    .map(projectBySlug)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      <LocalBusinessJsonLd />

      {/* ========== HERO & QUOTE WIZARD ========== */}
      <HomeHero initialPath={initialPath} />

      {/* ========== LOGO WALL ([CONFIRM] GATED) ========== */}
      {show(logoWall.confirmed) && (
        <div className="trust">
          <div className="wrap" style={{ gridTemplateColumns: `repeat(${logoWall.logos.length + 1}, 1fr)` }}>
            <div className="t">
              <div>
                <b>{logoWall.label}</b>
              </div>
            </div>
            {logoWall.logos.map((l) => (
              <div className="t" key={l.name}>
                <img src={l.src} alt={l.name} style={{ height: 24, width: 'auto' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      <WaveCut from="var(--navy-deep)" to="#F4EFE3" />

      {/* ========== WHAT WE DO ========== */}
      <section className="cs-block">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{home.whatWeDo.kicker}</span>
              <h2>{home.whatWeDo.heading}</h2>
              <p>{home.whatWeDo.intro}</p>
            </div>
          </ScrollReveal>
          <div className="svc-grid">
            {home.whatWeDo.cards.map((card, idx) => (
              <ScrollReveal key={card.title}>
                <div className={`svc${idx === home.whatWeDo.featureIndex ? ' feature' : ''}`}>
                  <span className="idx">{String(idx + 1).padStart(2, '0')}</span>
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

      {/* ========== RECENT PROJECTS ([CONFIRM] GATED) ========== */}
      {recentProjects.length > 0 && (
        <section className="cs-block" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <ScrollReveal>
              <div className="sec-head">
                <span className="kicker">{home.recentProjects.kicker}</span>
                <h2>{home.recentProjects.heading}</h2>
              </div>
            </ScrollReveal>
            <div className="svc-grid">
              {recentProjects.map((p, idx) => (
                <ScrollReveal key={p.slug}>
                  <div className="svc">
                    <span className="idx">{String(idx + 1).padStart(2, '0')}</span>
                    <h3>{p.title}</h3>
                    <span className="cat">{projectCat(p)}</span>
                    <p>{p.summary}</p>
                    <Link href="/projects" className="svc-link">
                      {home.recentProjects.link}
                    </Link>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== WHY SEA OF BLUE ========== */}
      <section className="cs-block why on-navy">
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{home.why.kicker}</span>
              <h2>{home.why.heading}</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="why-grid">
              {home.why.blocks.map((b) => (
                <div className="w" key={b.big}>
                  <div className="big">{b.big}</div>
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
              {serviceAreas.residential.map((a) => (
                <span key={a} className="chip">
                  {a}
                </span>
              ))}
            </div>
            <ServiceAreaChecker />
          </ScrollReveal>
        </div>
      </section>

      {/* ========== REVIEWS ========== */}
      <section className="cs-block" id="reviews" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ScrollReveal>
            <div className="sec-head">
              <span className="kicker">{home.reviews.kicker}</span>
              <h2>{home.reviews.heading}</h2>
            </div>
          </ScrollReveal>
          <div className="rvs">
            {reviews.items.map((rv) => (
              <ScrollReveal key={rv.name}>
                <div className="rv">
                  <div className="stars" aria-label="5 out of 5 stars">
                    ★★★★★
                  </div>
                  <p>&ldquo;{rv.quote}&rdquo;</p>
                  <b>{rv.name}</b>
                  <small>
                    {rv.context} · {reviews.sourceLabel}
                  </small>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
