import { describe, expect, it } from 'vitest';
import { findStandouts, reachPlatforms, totalsOf } from './results';

// Real numbers read from Zernio on January 2, 2027.
const real: Parameters<typeof totalsOf>[0] = [
  { platform: 'instagram', metrics: { views: 140, reach: 129, likes: 0, comments: 0, shares: 0, saves: 0 } },
  { platform: 'tiktok', metrics: { views: 176, reach: 0, likes: 5, comments: 0, shares: 0, saves: 1, engagement: 6 } },
  { platform: 'youtube', metrics: { views: 139, likes: 0, comments: 0 } },
];

describe('totals', () => {
  it('add up, and count reach only where it is reported', () => {
    expect(totalsOf(real)).toEqual({ views: 455, reach: 129, engagement: 6 });
    expect(reachPlatforms(real)).toEqual(['instagram']);
    expect(totalsOf([real[2]])).toEqual({ views: 139, reach: null, engagement: 0 });
    expect(totalsOf([{ platform: 'youtube', metrics: null }])).toEqual({ views: null, reach: null, engagement: null });
    expect(totalsOf([{ platform: 'youtube', metrics: null }, real[0]])).toEqual({ views: 140, reach: 129, engagement: 0 });
  });
});

describe('standouts', () => {
  const since = new Date('2027-01-01');
  const post = (id: string, platform: string, views: number, published_at = '2027-01-02T00:00:00Z') => ({
    id,
    published_at,
    targets: [{ platform, metrics: { views } }],
  });

  it('compare a post with its own platform', () => {
    const posts = [
      ...[100, 100, 100, 100, 600].map((views, i) => post(`ig${i}`, 'instagram', views)),
      ...[9000, 9000, 9000, 9000, 9000].map((views, i) => post(`tt${i}`, 'tiktok', views)),
    ];
    expect(findStandouts(posts, since)).toEqual([{ post: posts[4], platform: 'instagram', views: 600, times: 3 }]);
  });

  it('say nothing about a handful of posts or old ones', () => {
    expect(findStandouts([post('a', 'instagram', 10), post('b', 'instagram', 500)], since)).toEqual([]);
    const old = [10, 10, 10, 10].map((views, i) => post(`n${i}`, 'instagram', views));
    expect(findStandouts([...old, post('x', 'instagram', 900, '2026-06-01T00:00:00Z')], since)).toEqual([]);
  });
});
