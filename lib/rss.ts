import type { Metadata } from 'next';
import type { BlogPost } from '@/content/blog';
import { company } from '@/content/site';

export const RSS_FEED_URL = `${company.siteUrl}/rss.xml`;
export const RSS_FEED_TITLE = 'Sea of Blue Blog';

const CHANNEL_LINK = `${company.siteUrl}/blog`;
const CHANNEL_DESCRIPTION =
  'Commercial and residential cleaning tips from Sea of Blue, serving the Greater Toronto Area';
const CHANNEL_LANGUAGE = 'en-ca';

// RSS autodiscovery link for page metadata. Next.js replaces a layout's
// `alternates` with a page's own, so every metadata object that sets
// `alternates` must include these types as well.
export const rssAlternateTypes: NonNullable<Metadata['alternates']>['types'] = {
  'application/rss+xml': [{ url: RSS_FEED_URL, title: RSS_FEED_TITLE }],
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Posts carry a date only (YYYY-MM-DD). Midnight Eastern Standard Time
// (05:00 UTC) keeps the date the same in Toronto as on the site.
// toUTCString() produces an RFC 822 date, e.g. "Sun, 20 Dec 2026 05:00:00 GMT".
function toRfc822(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 5)).toUTCString();
}

// Builds the RSS 2.0 document. Pass posts newest first.
export function buildRssFeed(posts: BlogPost[]): string {
  const items = posts.map((post) => {
    const url = escapeXml(`${company.siteUrl}/blog/${post.slug}`);
    return [
      '    <item>',
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${toRfc822(post.date)}</pubDate>`,
      `      <description>${escapeXml(post.description)}</description>`,
      '    </item>',
    ].join('\n');
  });

  const lastBuildDate = posts[0] ? `    <lastBuildDate>${toRfc822(posts[0].date)}</lastBuildDate>` : null;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(RSS_FEED_TITLE)}</title>`,
    `    <link>${escapeXml(CHANNEL_LINK)}</link>`,
    `    <description>${escapeXml(CHANNEL_DESCRIPTION)}</description>`,
    `    <language>${CHANNEL_LANGUAGE}</language>`,
    ...(lastBuildDate ? [lastBuildDate] : []),
    `    <atom:link href="${escapeXml(RSS_FEED_URL)}" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
