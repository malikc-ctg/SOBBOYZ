import { sortedPosts } from '@/content/blog';
import { buildRssFeed } from '@/lib/rss';

// Served at https://seaofblue.ca/rss.xml (middleware rewrites seaofblue.ca to
// /customer-site). Generated at build time from content/blog.ts, so a new post
// appears in the feed on the next deploy.
export const dynamic = 'force-static';

export function GET() {
  return new Response(buildRssFeed(sortedPosts()), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
