import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://seaofblue.ca';
  const now = new Date();

  const entries: { path: string; changeFrequency: 'weekly' | 'monthly' | 'yearly'; priority: number }[] = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/construction', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/property-management', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/commercial', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/residential', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/projects', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/vendor-info', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/quote', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/apply', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  ];

  return entries.map((e) => ({
    url: `${baseUrl}${e.path}`,
    lastModified: now,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
