import type { Metadata } from 'next';
import { company, seo } from '@/content/site';
import { rssAlternateTypes } from '@/lib/rss';

export function buildMetadata(
  path: string,
  options?: { noindex?: boolean }
): Metadata {
  const entry = seo[path] || seo['/'];
  const canonicalUrl = path === '/' ? company.siteUrl : `${company.siteUrl}${path}`;

  return {
    title: entry.title,
    description: entry.description,
    alternates: {
      canonical: canonicalUrl,
      types: rssAlternateTypes,
    },
    openGraph: {
      title: entry.title,
      description: entry.description,
      url: canonicalUrl,
      siteName: company.name,
      locale: 'en_CA',
      type: 'website',
      images: [
        {
          url: company.logo,
          alt: company.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: entry.title,
      description: entry.description,
      images: [company.logo],
    },
    ...(options?.noindex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
  };
}
