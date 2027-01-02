/** A client's yes or no to marketing use of the footage of their job. Server only. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { ContentError } from './access';
import type { ContentPost } from './post-rules';
import { POST_COLUMNS, takeBack } from './posts';
import { nameOfPost } from './status';

export interface ConsentResult {
  /** Posts that had not gone out and were turned back into drafts. */
  takenBack: string[];
  /** Posts that could not be stopped yet, and why. Every sync tries again (see stopRefused). */
  notStopped: { post: string; reason: string }[];
  /** Posts that are already public and have to be removed on the platforms. */
  alreadyOut: string[];
}

/**
 * Records the client's answer. A "no" also takes back posts with footage of the
 * job that have not gone out. It is saved first: from then on the database
 * refuses to send anything new with that footage.
 */
export async function setConsent(
  service: SupabaseClient,
  actorId: string,
  jobId: string,
  allowed: boolean,
  note: string | null
): Promise<ConsentResult> {
  const { error } = await service
    .from('job_media_consent')
    .upsert({ job_id: jobId, allowed, note, set_by: actorId, set_at: new Date().toISOString() }, { onConflict: 'job_id' });
  if (error?.code === '23503') throw new ContentError('This job no longer exists', 404);
  if (error) throw error;

  const result: ConsentResult = { takenBack: [], notStopped: [], alreadyOut: [] };
  if (allowed) return result;

  const footage = await service.from('media_assets').select('id').eq('job_id', jobId);
  if (footage.error) throw footage.error;
  const ids = new Set((footage.data ?? []).map((asset) => asset.id as string));
  if (!ids.size) return result;

  const posts = await service
    .from('content_posts')
    .select(POST_COLUMNS)
    .eq('origin', 'app')
    .or('status.eq.sending,zernio_post_id.not.is.null');
  if (posts.error) throw posts.error;

  for (const post of (posts.data ?? []) as unknown as ContentPost[]) {
    const used = [...post.media_ids, ...post.source_ids, post.cover_asset_id];
    if (!used.some((id) => id && ids.has(id))) continue;
    if (post.status === 'published' || post.status === 'partial') {
      result.alreadyOut.push(nameOfPost(post));
    } else if (post.status === 'scheduled' || post.status === 'failed' || post.status === 'cancelled') {
      try {
        await takeBack(service, post);
        result.takenBack.push(nameOfPost(post));
      } catch (problem) {
        const { message } = problem as Error;
        result.notStopped.push({
          post: nameOfPost(post),
          reason: problem instanceof ContentError ? message : `${message}. The app tries again at its next check with Zernio.`,
        });
      }
    } else if (post.status === 'sending') {
      result.notStopped.push({ post: nameOfPost(post), reason: 'It is being sent right now, and is taken back after that.' });
    } else {
      result.notStopped.push({ post: nameOfPost(post), reason: 'It is going out right now.' });
    }
  }
  return result;
}
