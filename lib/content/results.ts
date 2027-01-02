/** Turns the platforms' numbers into the figures on the screens. Shared by server and browser. */

type Metrics = Record<string, number | null> | null;

interface Measured {
  platform: string;
  metrics: Metrics;
}

/** Each is null when no platform reported it (yet), which is something else than 0. */
export interface Totals {
  views: number | null;
  reach: number | null;
  /** Likes, comments, shares and saves together. */
  engagement: number | null;
}

const value = (metrics: Metrics, name: string) => metrics?.[name] ?? 0;

/** TikTok sends 0 where it has no reach to report: nobody reached, yet viewed, cannot be true. */
export const reachOf = (metrics: Metrics) =>
  metrics?.reach == null || (metrics.reach === 0 && value(metrics, 'views') > 0) ? null : metrics.reach;

export function totalsOf(targets: Measured[]): Totals {
  const sum = (counts: (number | null | undefined)[]) => {
    const known = counts.filter((count) => count != null);
    return known.length ? known.reduce((total, count) => total + count, 0) : null;
  };
  const all = targets.map(({ metrics }) => metrics);
  return {
    views: sum(all.map((metrics) => metrics?.views)),
    reach: sum(all.map(reachOf)),
    engagement: sum(['likes', 'comments', 'shares', 'saves'].flatMap((name) => all.map((metrics) => metrics?.[name]))),
  };
}

/** Platforms in these numbers that report reach, so the screen can say whose reach it is. */
export const reachPlatforms = (targets: Measured[]) =>
  Array.from(new Set(targets.filter(({ metrics }) => reachOf(metrics) !== null).map(({ platform }) => platform)));

/** An average over fewer posts than this says nothing. */
const MIN_POSTS = 5;
const STANDS_OUT = 1.5;

export interface Standout<Post> {
  post: Post;
  platform: string;
  views: number;
  /** How many times the platform's average this post was viewed. */
  times: number;
}

/** The recent posts that did best against the average of their own platform. */
export function findStandouts<Post extends { published_at: string | null; targets: Measured[] }>(
  posts: Post[],
  since: Date,
  count = 3
): Standout<Post>[] {
  const views = new Map<string, number[]>();
  for (const { targets } of posts) {
    for (const { platform, metrics } of targets) {
      if (metrics?.views != null) views.set(platform, [...(views.get(platform) ?? []), value(metrics, 'views')]);
    }
  }
  const average = (platform: string) => {
    const all = views.get(platform) ?? [];
    return all.length < MIN_POSTS ? 0 : all.reduce((sum, one) => sum + one, 0) / all.length;
  };

  return posts
    .filter((post) => post.published_at && Date.parse(post.published_at) >= since.getTime())
    .flatMap((post) => {
      const [best] = post.targets
        .filter(({ platform, metrics }) => metrics && average(platform) > 0)
        .map(({ platform, metrics }) => ({
          post,
          platform,
          views: value(metrics, 'views'),
          times: value(metrics, 'views') / average(platform),
        }))
        .sort((a, b) => b.times - a.times);
      return best && best.times >= STANDS_OUT ? [best] : [];
    })
    .sort((a, b) => b.times - a.times)
    .slice(0, count);
}
