/**
 * What a post is, what stops it from going out, and how it is described to
 * Zernio. Shared by the composer, which shows the problems while you write, and
 * the server, which checks them again before anything is sent.
 */
import { ZONE } from './time';

export type Platform = 'instagram' | 'facebook' | 'tiktok' | 'youtube';

export const PLATFORMS: Record<Platform, { name: string; captionLimit: number }> = {
  instagram: { name: 'Instagram', captionLimit: 2200 },
  facebook: { name: 'Facebook', captionLimit: 63206 },
  tiktok: { name: 'TikTok', captionLimit: 2200 },
  youtube: { name: 'YouTube', captionLimit: 5000 },
};

export const isPlatform = (value: string): value is Platform => Object.hasOwn(PLATFORMS, value);

export const platformName = (platform: string) => (isPlatform(platform) ? PLATFORMS[platform].name : platform);

/** For sorting, so that the platforms stand in the same order everywhere. */
export const byPlatform = (a: { platform: string }, b: { platform: string }) => {
  const order = Object.keys(PLATFORMS);
  return order.indexOf(a.platform) - order.indexOf(b.platform);
};

export interface PostTarget {
  platform: Platform;
  accountId: string;
  /** Replaces the post's caption on this platform. */
  caption: string | null;
  tiktok?: { comments: boolean; duets: boolean; stitches: boolean; ownBrand: boolean };
}

/** An account as a fresh post addresses it. */
export const newTarget = (platform: Platform, accountId: string): PostTarget => ({
  platform,
  accountId,
  caption: null,
  ...(platform === 'tiktok' && { tiktok: { comments: true, duets: true, stitches: true, ownBrand: false } }),
});

export interface PostContent {
  title: string;
  caption: string;
  platforms: PostTarget[];
  media_ids: string[];
  source_ids: string[];
  cover_asset_id: string | null;
  cover_ms: number | null;
  no_client_footage: boolean;
  scheduled_for: string | null;
}

export type PostStatus =
  | 'draft'
  | 'in_review'
  | 'changes_requested'
  | 'sending'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'partial'
  | 'failed'
  | 'cancelled';

export interface ContentPost extends PostContent {
  id: string;
  origin: 'app' | 'zernio' | 'outside';
  status: PostStatus;
  version: number;
  review_note: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  sending_started_at: string | null;
  zernio_post_id: string | null;
  published_at: string | null;
  thumbnail_url: string | null;
  last_error: string | null;
  created_at: string;
  targets: {
    platform: string;
    account_id: string;
    status: string;
    url: string | null;
    published_at: string | null;
    removed_at: string | null;
    error: string | null;
    metrics: Record<string, number | null> | null;
    metrics_synced_at: string | null;
  }[];
}

export const OPEN: PostStatus[] = ['draft', 'in_review', 'changes_requested', 'failed', 'cancelled'];

/** Still ours to change: nothing of it exists in Zernio. */
export const isEditable = (post: Pick<ContentPost, 'origin' | 'status' | 'zernio_post_id'>) =>
  post.origin === 'app' && !post.zernio_post_id && OPEN.includes(post.status);

/** A draft nobody wrote anything in, for example because "New post" was pressed by mistake. */
export const isBlank = (post: ContentPost) =>
  post.origin === 'app' &&
  post.status === 'draft' &&
  !post.title &&
  !post.caption &&
  !post.media_ids.length &&
  !post.source_ids.length;

/** The parts of a library file that decide whether it can be posted. */
export interface PostFile {
  id: string;
  original_filename: string;
  content_type: string;
  kind: 'video' | 'image';
  size_bytes: number;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
  job_id: string | null;
  job_number: string | null;
  consent: boolean;
}

export type PostFiles = ReadonlyMap<string, PostFile>;

export const TITLE_LIMIT = 100;
export const MAX_PHOTOS = 10;
/** Time for the file to reach Zernio before the post is due. */
export const MIN_LEAD_MINUTES = 5;

const MB = 1024 * 1024;
const MAX_SEND_BYTES = 5 * 1024 * MB;

export const captionFor = (post: Pick<PostContent, 'caption'>, target: Pick<PostTarget, 'caption'>) =>
  target.caption ?? post.caption;

const pick = (files: PostFiles, ids: (string | null)[]) => ids.flatMap((id) => (id && files.get(id) ? [files.get(id)!] : []));

/**
 * The footage whose origin must be known: the chosen clips, or the posted files
 * when no clips were chosen, plus the cover.
 */
export function footageWithoutJob(post: PostContent, files: PostFiles): PostFile[] {
  const origin = post.source_ids.length ? post.source_ids : post.media_ids;
  return pick(files, [...origin, post.cover_asset_id]).filter((file) => !file.job_id);
}

/** Jobs in this post whose client has not agreed to marketing use. */
export function jobsWithoutPermission(post: PostContent, files: PostFiles): { id: string; number: string }[] {
  const jobs = new Map<string, string>();
  for (const file of pick(files, [...post.media_ids, ...post.source_ids, post.cover_asset_id])) {
    if (file.job_id && !file.consent) jobs.set(file.job_id, file.job_number ?? 'a job');
  }
  return Array.from(jobs, ([id, number]) => ({ id, number }));
}

/** Everything that stops this post from being approved, in plain words. Empty when it is ready. */
export function findProblems(post: PostContent, files: PostFiles, now = new Date()): string[] {
  const problems: string[] = [];
  const media = pick(files, post.media_ids);
  const video = media.find((file) => file.kind === 'video');
  const on = (platform: Platform) => post.platforms.find((target) => target.platform === platform);

  if (!post.platforms.length) problems.push('Choose at least one platform.');
  if (!post.media_ids.length) problems.push('Choose the video or photos to post.');
  if (media.length < post.media_ids.length || (post.cover_asset_id && !files.has(post.cover_asset_id))) {
    problems.push('A file of this post is no longer in the library.');
  }
  if (video && media.length > 1) problems.push('Post one video, or up to 10 photos. They cannot be mixed.');
  if (media.length > MAX_PHOTOS) problems.push(`Choose at most ${MAX_PHOTOS} photos.`);

  for (const file of pick(files, [...post.media_ids, post.cover_asset_id])) {
    const extension = file.original_filename.split('.').pop()?.toUpperCase();
    if (/heic|heif|dng/.test(file.content_type)) {
      problems.push(`${file.original_filename}: platforms do not take ${extension} photos. Export it as JPEG.`);
    }
    if (file.size_bytes > MAX_SEND_BYTES) problems.push(`${file.original_filename} is over 5 GB, the most that can be sent.`);
  }
  const cover = post.cover_asset_id ? files.get(post.cover_asset_id) : undefined;
  if (cover && cover.kind !== 'image') problems.push('The cover has to be a photo.');

  for (const target of post.platforms) {
    const { name, captionLimit } = PLATFORMS[target.platform];
    const over = captionFor(post, target).length - captionLimit;
    if (over > 0) problems.push(`The ${name} caption is ${over} characters too long.`);
  }

  if (on('youtube')) {
    if (media.length && !video) problems.push('YouTube only takes videos.');
    if (!post.title.trim()) problems.push('YouTube needs a title.');
    if (post.title.length > TITLE_LIMIT) problems.push(`The title is over ${TITLE_LIMIT} characters.`);
    if (/[<>]/.test(post.title + captionFor(post, on('youtube')!))) {
      problems.push('YouTube does not allow < or > in the title or caption.');
    }
  }

  if (video) {
    const seconds = video.duration_ms === null ? null : video.duration_ms / 1000;
    if (on('instagram')) {
      if (video.size_bytes > 300 * MB) problems.push('Instagram takes videos up to 300 MB. Export a smaller version.');
      if (!/mp4|m4v|quicktime/.test(video.content_type)) problems.push('Instagram takes MP4 or MOV videos.');
      if (seconds !== null && (seconds < 3 || seconds > 15 * 60)) {
        problems.push('Instagram takes videos from 3 seconds to 15 minutes.');
      }
    }
    if (on('tiktok') && seconds !== null && (seconds < 3 || seconds > 10 * 60)) {
      problems.push('TikTok takes videos from 3 seconds to 10 minutes.');
    }
    if (on('facebook') && video.size_bytes > 4 * 1024 * MB) problems.push('Facebook takes videos up to 4 GB.');
  }

  const refused = jobsWithoutPermission(post, files);
  if (refused.length) {
    problems.push(`No client permission for ${refused.map((job) => job.number).join(', ')}.`);
  }
  if (!post.no_client_footage && footageWithoutJob(post, files).length) {
    problems.push('Some footage is not linked to a job. Link it, or confirm it shows no client’s property.');
  }

  if (post.scheduled_for && Date.parse(post.scheduled_for) < now.getTime() + MIN_LEAD_MINUTES * 60_000) {
    problems.push('The posting time has passed or is too close. Choose a later one.');
  }
  return problems;
}

/** Vertical and short enough for Facebook to take it as a Reel. */
function isFacebookReel(video: PostFile): boolean {
  if (!video.duration_ms || !video.width || !video.height) return false;
  const ratio = video.width / video.height;
  return video.duration_ms >= 3000 && video.duration_ms <= 90_000 && Math.abs(ratio - 9 / 16) < 0.01;
}

/** The body of Zernio's "create post" request. */
export function describeForZernio(
  post: PostContent,
  media: { file: PostFile; url: string }[],
  coverUrl: string | null,
  sendKey: string
): Record<string, unknown> {
  const video = media.find(({ file }) => file.kind === 'video')?.file;
  const coverMs = video && !coverUrl && post.cover_ms !== null ? post.cover_ms : undefined;
  const thumbnailUrl = video && coverUrl ? coverUrl : undefined;
  const title = post.title.trim() || undefined;

  const options: Record<Platform, (target: PostTarget) => Record<string, unknown>> = {
    instagram: () => (video ? { shareToFeed: true, thumbnailUrl, thumbOffset: coverMs } : {}),
    facebook: () => (video && isFacebookReel(video) ? { contentType: 'reel', title } : {}),
    tiktok: ({ tiktok }) => ({
      privacyLevel: 'PUBLIC_TO_EVERYONE',
      allowComment: tiktok?.comments ?? true,
      commercialContentType: tiktok?.ownBrand ? 'brand_organic' : 'none',
      // The approver ticks both in the approval window before anything is sent.
      contentPreviewConfirmed: true,
      expressConsentGiven: true,
      ...(video
        ? {
            allowDuet: tiktok?.duets ?? true,
            allowStitch: tiktok?.stitches ?? true,
            thumbnailUrl,
            videoCoverTimestampMs: coverMs,
          }
        : {}),
    }),
    youtube: () => ({ title, visibility: 'public', madeForKids: false, thumbnailUrl }),
  };

  // Through JSON, which leaves out everything undefined.
  return JSON.parse(
    JSON.stringify({
      content: post.caption,
      title,
      externalId: sendKey,
      timezone: ZONE,
      ...(post.scheduled_for ? { scheduledFor: new Date(post.scheduled_for).toISOString() } : { publishNow: true }),
      mediaItems: media.map(({ file, url }) => ({
        type: file.kind,
        url,
        filename: file.original_filename,
        mimeType: file.content_type,
        size: file.size_bytes,
        width: file.width ?? undefined,
        height: file.height ?? undefined,
        duration: file.duration_ms ? file.duration_ms / 1000 : undefined,
        thumbnail: file.kind === 'video' ? thumbnailUrl : undefined,
      })),
      platforms: post.platforms.map((target) => ({
        platform: target.platform,
        accountId: target.accountId,
        customContent: target.caption ?? undefined,
        platformOptions: options[target.platform](target),
      })),
    })
  );
}
