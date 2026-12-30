import type { Metadata } from 'next';
import { company } from '@/content/site';
import { getCityServicePage, type ServiceKey } from '@/content/locations';
import { rssAlternateTypes } from '@/lib/rss';

export function buildCityServiceMetadata(service: ServiceKey, citySlug: string): Metadata {
  const page = getCityServicePage(service, citySlug);
  if (!page) return {};
  const { config, city } = page;
  const title = config.title(city.name);
  const description = config.description(city.name);
  const url = `${company.siteUrl}${config.path}/${city.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url, types: rssAlternateTypes },
    openGraph: {
      title,
      description,
      url,
      siteName: company.name,
      locale: 'en_CA',
      type: 'website',
      images: [{ url: company.logo, alt: company.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [company.logo],
    },
  };
}
