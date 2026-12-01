import { company, serviceAreas, showEmail, showHours } from '@/content/site';

export function LocalBusinessJsonLd() {
  const sameAs = Object.values(company.social).filter(Boolean);
  const allCities = Array.from(
    new Set([
      ...serviceAreas.residential,
      ...serviceAreas.commercial,
      ...serviceAreas.byProject,
    ])
  );

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: company.name,
    url: company.siteUrl,
    telephone: company.phoneE164,
    ...(showEmail() ? { email: company.email } : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: company.locality,
      addressRegion: company.region,
      addressCountry: company.country,
    },
    areaServed: allCities.map((city) => ({
      '@type': 'City',
      name: city,
    })),
    ...(showHours() ? { openingHours: company.openingHoursSchema } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function FaqJsonLd({ items }: { items: { q: string; a: string }[] }) {
  if (!items.length) return null;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
