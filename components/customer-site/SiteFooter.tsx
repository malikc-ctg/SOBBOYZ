import Link from 'next/link';
import { company, footer, nav, showEmail, showHours } from '@/content/site';
import { visibleProjects } from '@/content/projects';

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
      <div className="wrap">
        <div className="ft">
          <div>
            <Link className="logo" href="/" style={{ marginBottom: 16 }}>
              <img
                src="/nav-logo.png?v=2"
                alt={nav.logoAlt}
                style={{ height: '22px', width: 'auto', display: 'block' }}
              />
            </Link>
            <p>{footer.description()}</p>
            <p style={{ marginTop: 14 }}>
              <strong style={{ color: 'var(--cream)' }}>{footer.serviceAreasHeading}:</strong>{' '}
              {footer.serviceAreasText()}
            </p>
            {socialItems.length > 0 && (
              <div className="ft-social">
                {socialItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div>
            <h4>{footer.services.heading}</h4>
            {footer.services.links.map((l) => (
              <Link key={l.href + l.label} href={l.href}>
                {l.label}
              </Link>
            ))}
          </div>
          <div>
            <h4>{footer.companyCol.heading}</h4>
            {companyLinks.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </div>
          <div>
            <h4>{footer.contact.heading}</h4>
            <a href={company.phoneTel}>{footer.contact.call}</a>
            <a href={company.phoneSms}>{footer.contact.text}</a>
            {showEmail() && (
              <a href={`mailto:${company.email}`}>{company.email}</a>
            )}
            {showHours() && <p style={{ marginTop: 8 }}>{company.hours}</p>}
          </div>
        </div>
        <div className="copyright">
          <span>{footer.copyright}</span>
          <span>{footer.location}</span>
        </div>
      </div>
    </footer>
  );
}
