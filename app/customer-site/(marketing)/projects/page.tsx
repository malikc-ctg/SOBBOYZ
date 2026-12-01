import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import type { Metadata } from 'next';
import { company, projectsPage } from '@/content/site';
import { projectCat, sectorLabel, visibleProjects } from '@/content/projects';
import { buildMetadata } from '@/lib/seo-metadata';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';
import { WaveCut } from '@/components/customer-site/WaveCut';

export function generateMetadata(): Metadata {
  const hasProjects = visibleProjects().length > 0;
  return buildMetadata('/projects', { noindex: !hasProjects });
}

function publicFileExists(relUrl: string): boolean {
  try {
    const clean = relUrl.replace(/^\//, '');
    return fs.existsSync(path.join(process.cwd(), 'public', clean));
  } catch {
    return false;
  }
}

export default function ProjectsPage() {
  const list = visibleProjects();

  return (
    <>
      {/* ========== PAGE HERO ========== */}
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            {projectsPage.kicker}
          </span>
          <h1>{projectsPage.h1}</h1>
          <p>{projectsPage.intro}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <Link className="btn btn-cream" href="/#quote">
              {projectsPage.primaryCta}
            </Link>
            <a className="btn btn-ghost" href={company.phoneTel}>
              {projectsPage.secondaryCta}
            </a>
          </div>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      {/* ========== PROJECT CARDS ========== */}
      <section className="cs-block">
        <div className="wrap">
          {list.length === 0 ? (
            <ScrollReveal>
              <div className="sec-head" style={{ marginBottom: 0 }}>
                <span className="kicker">{projectsPage.listKicker}</span>
                <h2>{projectsPage.listHeading}</h2>
                <p>{projectsPage.empty}</p>
              </div>
            </ScrollReveal>
          ) : (
            <div className="svc-grid">
              {list.map((p, idx) => {
                const hasAfter = publicFileExists(p.afterImage);
                return (
                  <ScrollReveal key={p.slug}>
                    <div className="svc">
                      {hasAfter && (
                        <img
                          src={p.afterImage}
                          alt={p.alt}
                          className="w-full h-auto block"
                          style={{ marginBottom: 16 }}
                        />
                      )}
                      <span className="idx">
                        {String(idx + 1).padStart(2, '0')} · {sectorLabel[p.sector]}
                      </span>
                      <h3>{p.title}</h3>
                      <span className="cat">{projectCat(p)}</span>
                      <p>{p.summary}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
