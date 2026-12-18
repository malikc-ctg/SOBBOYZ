import { company, serviceAreas, showEmail, showHours } from '@/content/site';

const LOCAL_BUSINESS_ID = `${company.siteUrl}/#localbusiness`;

function buildAreaServed() {
  return serviceAreas.schema.map((city) => ({
    '@type': 'City',
    name: city,
  }));
}

function buildProviderRef() {
  return {
    '@type': 'LocalBusiness',
    '@id': LOCAL_BUSINESS_ID,
    name: company.name,
    legalName: company.legalName,
    url: company.siteUrl,
    telephone: company.phoneE164,
    address: {
      '@type': 'PostalAddress',
      addressLocality: company.locality,
      addressRegion: company.region,
      addressCountry: company.country,
    },
  };
}

export function LocalBusinessJsonLd() {
  const sameAs = [
    company.googleBusinessUrl,
    ...Object.values(company.social),
  ].filter(Boolean);

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    ...buildProviderRef(),
    ...(showEmail() ? { email: company.email } : {}),
    areaServed: buildAreaServed(),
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

export function ServiceJsonLd({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description,
    url: `${company.siteUrl}${path}`,
    provider: buildProviderRef(),
    areaServed: buildAreaServed(),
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

export function BlogPostingJsonLd({
  title,
  description,
  path,
  date,
}: {
  title: string;
  description: string;
  path: string;
  date: string;
}) {
  const url = `${company.siteUrl}${path}`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    url,
    mainEntityOfPage: url,
    datePublished: date,
    dateModified: date,
    inLanguage: 'en-CA',
    image: `${company.siteUrl}${company.logo}`,
    author: { '@type': 'Organization', '@id': LOCAL_BUSINESS_ID, name: company.name, url: company.siteUrl },
    publisher: {
      '@type': 'Organization',
      '@id': LOCAL_BUSINESS_ID,
      name: company.name,
      url: company.siteUrl,
      logo: { '@type': 'ImageObject', url: `${company.siteUrl}${company.logo}` },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function CityServiceJsonLd({
  name,
  description,
  path,
  city,
  region,
}: {
  name: string;
  description: string;
  path: string;
  city: string;
  region: string;
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    serviceType: name,
    description,
    url: `${company.siteUrl}${path}`,
    provider: buildProviderRef(),
    areaServed: {
      '@type': 'City',
      name: city,
      containedInPlace: { '@type': 'AdministrativeArea', name: `${region}, Ontario` },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${company.siteUrl}${item.path}`,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
