import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://seaofblue.ca';

  const entries: {
    path: string;
    lastModified: string;
    changeFrequency: 'weekly' | 'monthly' | 'yearly';
    priority: number;
  }[] = [
    { path: '', lastModified: '2026-12-12', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/construction', lastModified: '2026-12-12', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/property-management', lastModified: '2026-12-12', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/commercial', lastModified: '2026-12-12', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/residential', lastModified: '2026-12-12', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/vendor-info', lastModified: '2026-12-01', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/apply', lastModified: '2026-12-12', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/terms', lastModified: '2026-12-01', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/privacy', lastModified: '2026-12-01', changeFrequency: 'yearly', priority: 0.3 },
  ];

  return entries.map((e) => ({
    url: `${baseUrl}${e.path}`,
    lastModified: e.lastModified,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
