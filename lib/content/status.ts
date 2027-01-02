/** How the state of a post is worded and colored on every screen. */
import type { ContentPost, PostStatus } from './post-rules';

export type Tone = 'quiet' | 'todo' | 'busy' | 'good' | 'bad';

export const STATUS: Record<PostStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'quiet' },
  in_review: { label: 'To approve', tone: 'todo' },
  changes_requested: { label: 'Changes asked', tone: 'todo' },
  sending: { label: 'Sending', tone: 'busy' },
  scheduled: { label: 'Scheduled', tone: 'busy' },
  publishing: { label: 'Going out', tone: 'busy' },
  published: { label: 'Published', tone: 'good' },
  partial: { label: 'Partly failed', tone: 'bad' },
  failed: { label: 'Failed', tone: 'bad' },
  cancelled: { label: 'Stopped', tone: 'todo' },
};

/** One platform's part of a post, in Zernio's words and ours. */
const LEGS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting', tone: 'quiet' },
  processing: { label: 'Going out', tone: 'busy' },
  uploading: { label: 'Going out', tone: 'busy' },
  published: { label: 'Published', tone: 'good' },
  failed: { label: 'Failed', tone: 'bad' },
  cancelled: { label: 'Stopped', tone: 'todo' },
};

export const legStatus = (leg: { status: string; removed_at: string | null }) =>
  leg.removed_at ? { label: 'Removed', tone: 'quiet' as Tone } : (LEGS[leg.status] ?? LEGS.pending);

export const nameOfPost = (post: Pick<ContentPost, 'title' | 'caption'>) =>
  post.title.trim() || post.caption.trim().split('\n')[0] || 'Untitled post';

/** When the post goes out or went out, if that is known. */
export const timeOfPost = (post: Pick<ContentPost, 'scheduled_for' | 'published_at'>) =>
  post.published_at ?? post.scheduled_for;

/** What someone should do about a waiting post, most urgent first. */
const URGENCY: PostStatus[] = ['failed', 'partial', 'sending', 'in_review', 'changes_requested', 'cancelled', 'draft'];

export const byUrgency = (a: ContentPost, b: ContentPost) =>
  URGENCY.indexOf(a.status) - URGENCY.indexOf(b.status) || b.created_at.localeCompare(a.created_at);

const compact = new Intl.NumberFormat('en-CA', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en-CA');

/** 1,284 in full; 12.9K from ten thousand up. */
export const formatCount = (count: number) => (count < 10_000 ? full : compact).format(count);

export function formatLength(ms: number): string {
  const seconds = Math.round(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}
