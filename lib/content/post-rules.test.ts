import { describe, expect, it } from 'vitest';
import { describeForZernio, findProblems, type PostContent, type PostFile, type PostTarget } from './post-rules';

const MB = 1024 * 1024;

const file = (id: string, change: Partial<PostFile> = {}): PostFile => ({
  id,
  original_filename: `${id}.mp4`,
  content_type: 'video/mp4',
  kind: 'video',
  size_bytes: 50 * MB,
  duration_ms: 20_000,
  width: 1080,
  height: 1920,
  job_id: 'job',
  job_number: 'SOB-1',
  consent: true,
  ...change,
});
const photo = (id: string, change: Partial<PostFile> = {}) =>
  file(id, { kind: 'image', content_type: 'image/jpeg', original_filename: `${id}.jpg`, duration_ms: null, ...change });

const on = (...platforms: PostTarget['platform'][]): PostTarget[] =>
  platforms.map((platform) => ({ platform, accountId: platform, caption: null }));

const post = (change: Partial<PostContent> = {}): PostContent => ({
  title: 'Title',
  caption: 'Caption',
  platforms: on('instagram'),
  media_ids: ['video'],
  source_ids: [],
  cover_asset_id: null,
  cover_ms: null,
  no_client_footage: false,
  scheduled_for: null,
  ...change,
});
const problems = (change: Partial<PostContent>, ...files: PostFile[]) =>
  findProblems(post(change), new Map(files.map((one) => [one.id, one])));
const withVideo = (platform: PostTarget['platform'], change: Partial<PostFile>) =>
  problems({ platforms: on(platform) }, file('video', change));

describe('what stops a post', () => {
  it('lets a normal post through on every platform', () => {
    expect(problems({ platforms: on('instagram', 'facebook', 'tiktok', 'youtube') }, file('video'))).toEqual([]);
  });

  it('wants something to post and somewhere to post it', () => {
    expect(problems({ platforms: [], media_ids: [] })).toEqual([
      'Choose at least one platform.',
      'Choose the video or photos to post.',
    ]);
    expect(problems({})).toEqual(['A file of this post is no longer in the library.']);
  });

  it('posts one video or up to ten photos', () => {
    expect(problems({ media_ids: ['video', 'a'] }, file('video'), photo('a'))).toHaveLength(1);
    const photos = Array.from({ length: 11 }, (_, i) => photo(`p${i}`));
    const ids = photos.map(({ id }) => id);
    expect(problems({ media_ids: ids }, ...photos)).toEqual(['Choose at most 10 photos.']);
    expect(problems({ media_ids: ids.slice(0, 10) }, ...photos)).toEqual([]);
  });

  it('refuses iPhone photo formats that no platform takes', () => {
    const heic = photo('a', { content_type: 'image/heic', original_filename: 'IMG_1.heic' });
    expect(problems({ media_ids: ['a'] }, heic)).toEqual(['IMG_1.heic: platforms do not take HEIC photos. Export it as JPEG.']);
  });

  it('knows the limits of each platform', () => {
    expect(withVideo('instagram', { size_bytes: 301 * MB })).toHaveLength(1);
    expect(withVideo('instagram', { content_type: 'video/webm' })).toHaveLength(1);
    expect(withVideo('instagram', { content_type: 'video/quicktime' })).toEqual([]);
    expect(withVideo('instagram', { duration_ms: 2_900 })).toHaveLength(1);
    expect(withVideo('instagram', { duration_ms: 901_000 })).toHaveLength(1);
    expect(withVideo('tiktok', { duration_ms: 601_000 })).toHaveLength(1);
    expect(withVideo('facebook', { duration_ms: 601_000, size_bytes: 500 * MB })).toEqual([]);
    expect(withVideo('youtube', { size_bytes: 6000 * MB })).toHaveLength(1);
    // Unknown length: Zernio has the last word.
    expect(withVideo('tiktok', { duration_ms: null })).toEqual([]);
  });

  it('wants a proper YouTube title and a video', () => {
    expect(problems({ platforms: on('youtube'), title: ' ' }, file('video'))).toEqual(['YouTube needs a title.']);
    expect(problems({ platforms: on('youtube'), title: 'a < b' }, file('video'))).toHaveLength(1);
    expect(problems({ platforms: on('youtube'), title: 'x'.repeat(101) }, file('video'))).toHaveLength(1);
    expect(problems({ platforms: on('youtube'), media_ids: ['a'] }, photo('a'))).toEqual(['YouTube only takes videos.']);
  });

  it('measures the caption each platform will get', () => {
    const long = 'x'.repeat(2203);
    const own: PostTarget[] = [
      { platform: 'instagram', accountId: 'a', caption: 'Short' },
      { platform: 'facebook', accountId: 'b', caption: null },
      { platform: 'tiktok', accountId: 'c', caption: null },
    ];
    expect(problems({ caption: long, platforms: own }, file('video'))).toEqual(['The TikTok caption is 3 characters too long.']);
  });

  it('wants time to send the file', () => {
    const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
    expect(problems({ scheduled_for: inMinutes(4) }, file('video'))).toHaveLength(1);
    expect(problems({ scheduled_for: inMinutes(6) }, file('video'))).toEqual([]);
  });
});

describe('the request to Zernio', () => {
  const describePost = (change: Partial<PostContent>, media: PostFile[], cover: string | null = null) =>
    describeForZernio(
      post(change),
      media.map((one) => ({ file: one, url: `https://z/${one.id}` })),
      cover,
      'key'
    ) as any;

  it('posts a vertical video under 90 seconds as a Reel on Facebook, anything else as a video', () => {
    const facebook = (change: Partial<PostFile>) =>
      describePost({ platforms: on('facebook') }, [file('video', change)]).platforms[0].platformOptions;
    expect(facebook({})).toEqual({ contentType: 'reel', title: 'Title' });
    expect(facebook({ duration_ms: 91_000 })).toEqual({});
    expect(facebook({ width: 1920, height: 1080 })).toEqual({});
  });

  it('uses the chosen frame as cover only without a cover photo', () => {
    const options = (cover: string | null) =>
      describePost({ platforms: on('instagram', 'tiktok'), cover_ms: 1500 }, [file('video')], cover).platforms.map(
        (leg: any) => leg.platformOptions
      );
    expect(options(null)).toMatchObject([{ thumbOffset: 1500 }, { videoCoverTimestampMs: 1500 }]);
    expect(options('https://z/cover')[0]).toEqual({ shareToFeed: true, thumbnailUrl: 'https://z/cover' });
    expect(options('https://z/cover')[1]).not.toHaveProperty('videoCoverTimestampMs');
  });

  it('leaves video settings out of photo posts', () => {
    const { platforms, mediaItems } = describePost({ platforms: on('instagram', 'tiktok'), media_ids: ['a', 'b'] }, [
      photo('a'),
      photo('b'),
    ]);
    expect(platforms[0].platformOptions).toEqual({});
    expect(platforms[1].platformOptions).not.toHaveProperty('allowDuet');
    expect(mediaItems.map((item: any) => item.url)).toEqual(['https://z/a', 'https://z/b']);
  });

  it('publishes now or at the exact time', () => {
    expect(describePost({}, [file('video')])).toMatchObject({ publishNow: true, externalId: 'key' });
    const later = describePost({ scheduled_for: '2027-01-05T18:00:00-05:00' }, [file('video')]);
    expect(later.scheduledFor).toBe('2027-01-05T23:00:00.000Z');
    expect(later).not.toHaveProperty('publishNow');
  });
});
