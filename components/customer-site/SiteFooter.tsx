import Link from 'next/link';
import { company, footer, nav, showEmail, showHours } from '@/content/site';
import { visibleProjects } from '@/content/projects';
import { FooterWordmark } from './FooterWordmark';

export function SiteFooter() {
  const hasProjects = visibleProjects().length > 0;
  const companyLinks = footer.companyCol.links.filter(
    (l) => !l.requiresProjects || hasProjects
  );

  const socialItems = [
    company.social.instagram
      ? { href: company.social.instagram, label: footer.socialLabels.instagram }
      : null,
    company.social.facebook
      ? { href: company.social.facebook, label: footer.socialLabels.facebook }
      : null,
    company.social.tiktok
      ? { href: company.social.tiktok, label: footer.socialLabels.tiktok }
      : null,
    company.googleBusinessUrl
      ? { href: company.googleBusinessUrl, label: footer.socialLabels.googleReviews }
      : null,
  ].filter((item): item is { href: string; label: string } => Boolean(item));

  return (
    <footer className="cs-footer">
      <div className="ft">
        <div className="ft-cta">
          <h4>{footer.contact.heading}</h4>
          <a className="ft-phone" href={company.phoneTel} aria-label={footer.contact.call}>
            {company.phoneDisplay}
          </a>
          <div className="ft-inline">
            <a href={company.phoneSms}>{footer.contact.text}</a>
            {showEmail() && <a href={`mailto:${company.email}`}>{company.email}</a>}
          </div>
          {showHours() && <p>{company.hours}</p>}
          <p>{footer.description()}</p>
          <p className="ft-legal">{footer.copyright}</p>
        </div>
        <div className="ft-links">
          <h4>{footer.services.heading}</h4>
          {footer.services.links.map((l) => (
            <Link key={l.href + l.label} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="ft-links">
          <h4>{footer.companyCol.heading}</h4>
          {companyLinks.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="ft-info">
          <div>
            <h4>{footer.findUsHeading}</h4>
            <p>{footer.location}</p>
          </div>
          {socialItems.length > 0 && (
            <div>
              <h4>{footer.followUsHeading}</h4>
              <div className="ft-inline">
                {socialItems.map((item) => (
                  <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer">
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          )}
          <div>
            <h4>{footer.serviceAreasHeading}</h4>
            <p>{footer.serviceAreasText()}</p>
          </div>
        </div>
      </div>
      <picture>
        <source media="(max-width: 600px)" srcSet="/footer-skyline-phone.svg" width={560} height={244} />
        <img className="ft-sky" src="/footer-skyline.svg" alt="" width={1392} height={306} loading="lazy" />
      </picture>
      <FooterWordmark label={nav.logoAlt} />
    </footer>
  );
}
